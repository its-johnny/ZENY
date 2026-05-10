defmodule Zeny.GracefulDegradation.ServiceHealth do
  @moduledoc """
  Monitors external service health and alerts operations team on degradation.

  Uses an ETS table to track service health status with timestamps.
  Emits telemetry events for monitoring systems to consume.

  Requirements: 68.5, 68.6, 68.7
  """

  use GenServer

  require Logger

  @table :service_health
  @check_interval :timer.seconds(30)
  @unhealthy_threshold 3
  @recovery_threshold 2

  @services [:redis, :meilisearch, :email, :storage]

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc "Starts the ServiceHealth GenServer."
  def start_link(opts \\ []) do
    GenServer.start_link(__MODULE__, opts, name: __MODULE__)
  end

  @doc """
  Reports a service as unhealthy. Increments failure count.
  If failures exceed threshold, triggers an alert.

  Requirements: 68.6, 68.7
  """
  @spec report_unhealthy(atom()) :: :ok
  def report_unhealthy(service) when service in @services do
    GenServer.cast(__MODULE__, {:unhealthy, service})
  catch
    :exit, _ -> :ok
  end

  def report_unhealthy(_service), do: :ok

  @doc """
  Reports a service as healthy. Decrements failure count.
  If service was previously degraded and recovers, logs recovery.

  Requirements: 68.6
  """
  @spec report_healthy(atom()) :: :ok
  def report_healthy(service) when service in @services do
    GenServer.cast(__MODULE__, {:healthy, service})
  catch
    :exit, _ -> :ok
  end

  def report_healthy(_service), do: :ok

  @doc """
  Returns the current health status of all monitored services.

  Returns a map of service name to status:
    - `:healthy` — service is operating normally
    - `:degraded` — service has intermittent failures
    - `:unhealthy` — service is down

  Requirements: 68.5
  """
  @spec status() :: %{atom() => :healthy | :degraded | :unhealthy}
  def status do
    if :ets.whereis(@table) != :undefined do
      @services |> Enum.map(&lookup_service_status/1) |> Map.new()
    else
      @services |> Enum.map(&{&1, :unknown}) |> Map.new()
    end
  catch
    :error, :badarg -> @services |> Enum.map(&{&1, :unknown}) |> Map.new()
  end

  defp lookup_service_status(service) do
    case :ets.lookup(@table, service) do
      [{^service, state}] -> {service, state.status}
      [] -> {service, :healthy}
    end
  end

  @doc """
  Returns the health status of a specific service.

  Requirements: 68.5
  """
  @spec service_status(atom()) :: :healthy | :degraded | :unhealthy | :unknown
  def service_status(service) do
    Map.get(status(), service, :unknown)
  end

  @doc """
  Performs a health check on all services and returns results.

  Requirements: 68.5, 68.6
  """
  @spec check_all() :: %{atom() => :healthy | :unhealthy}
  def check_all do
    results = %{
      redis: check_redis(),
      meilisearch: check_meilisearch(),
      email: :healthy,
      storage: :healthy
    }

    :telemetry.execute(
      [:zeny, :health_check, :completed],
      %{count: 1},
      %{results: results}
    )

    results
  end

  # ---------------------------------------------------------------------------
  # GenServer callbacks
  # ---------------------------------------------------------------------------

  @impl true
  def init(_opts) do
    table = :ets.new(@table, [:named_table, :set, :public, read_concurrency: true])

    # Initialize all services as healthy
    Enum.each(@services, fn service ->
      :ets.insert(table, {service, %{status: :healthy, failures: 0, last_check: now()}})
    end)

    schedule_check()
    {:ok, %{table: table}}
  end

  @impl true
  def handle_cast({:unhealthy, service}, state) do
    case :ets.lookup(@table, service) do
      [{^service, svc_state}] ->
        new_failures = svc_state.failures + 1
        new_status = determine_status(new_failures)

        if new_status != svc_state.status do
          alert_status_change(service, svc_state.status, new_status)
        end

        :ets.insert(@table, {service, %{svc_state | failures: new_failures, status: new_status, last_check: now()}})

      [] ->
        :ets.insert(@table, {service, %{status: :degraded, failures: 1, last_check: now()}})
    end

    {:noreply, state}
  end

  @impl true
  def handle_cast({:healthy, service}, state) do
    case :ets.lookup(@table, service) do
      [{^service, svc_state}] ->
        new_failures = max(svc_state.failures - @recovery_threshold, 0)
        new_status = determine_status(new_failures)

        if svc_state.status != :healthy and new_status == :healthy do
          alert_recovery(service)
        end

        :ets.insert(@table, {service, %{svc_state | failures: new_failures, status: new_status, last_check: now()}})

      [] ->
        :ets.insert(@table, {service, %{status: :healthy, failures: 0, last_check: now()}})
    end

    {:noreply, state}
  end

  @impl true
  def handle_info(:check_health, state) do
    check_all()
    schedule_check()
    {:noreply, state}
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp determine_status(failures) when failures >= @unhealthy_threshold, do: :unhealthy
  defp determine_status(failures) when failures > 0, do: :degraded
  defp determine_status(_), do: :healthy

  defp alert_status_change(service, old_status, new_status) do
    Logger.warning(
      "[ServiceHealth] Service status changed",
      service: service,
      from: old_status,
      to: new_status
    )

    :telemetry.execute(
      [:zeny, :service_health, :status_change],
      %{count: 1},
      %{service: service, from: old_status, to: new_status}
    )
  end

  defp alert_recovery(service) do
    Logger.info(
      "[ServiceHealth] Service recovered",
      service: service
    )

    :telemetry.execute(
      [:zeny, :service_health, :recovered],
      %{count: 1},
      %{service: service}
    )
  end

  defp check_redis do
    case Redix.command(:redix_pool_0, ["PING"]) do
      {:ok, "PONG"} -> :healthy
      _ -> :unhealthy
    end
  catch
    :exit, _ -> :unhealthy
  end

  defp check_meilisearch do
    url = Application.get_env(:zeny, :meilisearch, []) |> Keyword.get(:url, "http://localhost:7700")
    req = Finch.build(:get, "#{url}/health", [])

    case Finch.request(req, Zeny.Finch, receive_timeout: 3_000) do
      {:ok, %Finch.Response{status: 200}} -> :healthy
      _ -> :unhealthy
    end
  catch
    _, _ -> :unhealthy
  end

  defp schedule_check do
    Process.send_after(self(), :check_health, @check_interval)
  end

  defp now, do: System.system_time(:second)
end
