defmodule Zeny.TelemetryHandler do
  @moduledoc """
  Attaches telemetry handlers for Phoenix requests, Ecto queries, Oban jobs,
  and external HTTP service calls via Finch.

  Requirements: 74.1, 74.2, 74.3, 74.4, 74.5, 28.7
  """

  require Logger

  # Threshold in milliseconds for slow-response alerting (Req 28.7, 74.5)
  @slow_response_threshold_ms 300
  # Threshold in milliseconds for slow external service call alerting (Req 74.3, 74.5)
  @slow_external_call_threshold_ms 500
  # Threshold in milliseconds for slow DB query alerting (Req 74.2, 74.5)
  @slow_query_threshold_ms 1000

  def attach do
    # Track every request at the endpoint level (fires even for unmatched routes)
    # Requirements: 74.1
    :telemetry.attach(
      "zeny-phoenix-endpoint-stop",
      [:phoenix, :endpoint, :stop],
      &__MODULE__.handle_endpoint_stop/4,
      nil
    )

    # Track matched-route requests with route/status metadata
    # Requirements: 74.1
    :telemetry.attach(
      "zeny-phoenix-request-stop",
      [:phoenix, :router_dispatch, :stop],
      &__MODULE__.handle_request_stop/4,
      nil
    )

    # Track Ecto query performance (Req 74.2)
    :telemetry.attach(
      "zeny-ecto-query",
      [:zeny, :repo, :query],
      &__MODULE__.handle_ecto_query/4,
      nil
    )

    # Track Oban job performance (Req 74.4)
    :telemetry.attach(
      "zeny-oban-job-stop",
      [:oban, :job, :stop],
      &__MODULE__.handle_oban_job_stop/4,
      nil
    )

    :telemetry.attach(
      "zeny-oban-job-exception",
      [:oban, :job, :exception],
      &__MODULE__.handle_oban_job_exception/4,
      nil
    )

    # Track external HTTP service call latency via Finch (Req 74.3)
    :telemetry.attach(
      "zeny-finch-request-stop",
      [:finch, :request, :stop],
      &__MODULE__.handle_finch_request_stop/4,
      nil
    )

    :telemetry.attach(
      "zeny-finch-request-exception",
      [:finch, :request, :exception],
      &__MODULE__.handle_finch_request_exception/4,
      nil
    )

    attach_image_metrics()
  end

  @doc """
  Attaches dedicated telemetry handlers for image processing job metrics.

  Tracks success/failure rates for `Zeny.Workers.ProcessImage` jobs separately
  from the generic Oban handlers, emitting structured log entries with duration,
  resource_type, and attempt count.

  Requirements: 64.7
  """
  def attach_image_metrics do
    :telemetry.attach(
      "zeny-image-processing-stop",
      [:oban, :job, :stop],
      &__MODULE__.handle_image_job_stop/4,
      nil
    )

    :telemetry.attach(
      "zeny-image-processing-exception",
      [:oban, :job, :exception],
      &__MODULE__.handle_image_job_exception/4,
      nil
    )
  end

  # ---------------------------------------------------------------------------
  # Phoenix endpoint handler (fires for every request, including unmatched routes)
  # Requirements: 74.1
  # ---------------------------------------------------------------------------

  @doc """
  Handles `[:phoenix, :endpoint, :stop]` events.

  Logs every request at the endpoint level (including those that don't match a
  route). Emits a slow-response alert when duration exceeds
  #{@slow_response_threshold_ms}ms (Req 28.7, 74.5).
  """
  def handle_endpoint_stop(_event, %{duration: duration}, %{conn: conn}, _config) do
    duration_ms = System.convert_time_unit(duration, :native, :millisecond)

    Logger.info("endpoint_request",
      method: conn.method,
      path: conn.request_path,
      status: conn.status,
      duration_ms: duration_ms
    )

    if duration_ms > @slow_response_threshold_ms do
      Logger.warning("slow_response",
        method: conn.method,
        path: conn.request_path,
        status: conn.status,
        duration_ms: duration_ms,
        alert: :slow_response
      )
    end

    :ok
  end

  def handle_endpoint_stop(_event, _measurements, _metadata, _config), do: :ok

  # ---------------------------------------------------------------------------
  # Phoenix router dispatch handler (fires for matched routes)
  # Requirements: 74.1, 28.7, 74.5
  # ---------------------------------------------------------------------------

  def handle_request_stop(_event, %{duration: duration}, %{conn: conn}, _config) do
    duration_ms = System.convert_time_unit(duration, :native, :millisecond)

    Logger.info("request",
      method: conn.method,
      path: conn.request_path,
      status: conn.status,
      duration_ms: duration_ms
    )

    if duration_ms > @slow_response_threshold_ms do
      Logger.warning("slow_response",
        method: conn.method,
        path: conn.request_path,
        status: conn.status,
        duration_ms: duration_ms,
        alert: :slow_response
      )
    end

    :ok
  end

  def handle_request_stop(_event, _measurements, _metadata, _config), do: :ok

  # ---------------------------------------------------------------------------
  # Ecto query handler
  # Requirements: 74.2, 74.5
  # ---------------------------------------------------------------------------

  def handle_ecto_query(_event, %{total_time: total_time} = _measurements, metadata, _config) do
    duration_ms = System.convert_time_unit(total_time, :native, :millisecond)

    if duration_ms > @slow_query_threshold_ms do
      Logger.warning("slow_query",
        query: metadata[:query],
        duration_ms: duration_ms,
        source: metadata[:source],
        alert: :slow_query
      )
    end
  end

  def handle_ecto_query(_event, _measurements, _metadata, _config), do: :ok

  # ---------------------------------------------------------------------------
  # Oban job handlers
  # Requirements: 74.4
  # ---------------------------------------------------------------------------

  def handle_oban_job_stop(_event, %{duration: duration}, %{job: job}, _config) do
    duration_ms = System.convert_time_unit(duration, :native, :millisecond)

    Logger.info("oban_job_complete",
      worker: job.worker,
      queue: job.queue,
      duration_ms: duration_ms
    )
  end

  def handle_oban_job_stop(_event, _measurements, _metadata, _config), do: :ok

  def handle_oban_job_exception(
        _event,
        _measurements,
        %{job: job, kind: kind, reason: reason},
        _config
      ) do
    Logger.error("oban_job_failed",
      worker: job.worker,
      queue: job.queue,
      kind: kind,
      reason: inspect(reason)
    )
  end

  def handle_oban_job_exception(_event, _measurements, _metadata, _config), do: :ok

  # ---------------------------------------------------------------------------
  # Finch HTTP client handlers (external service call latency)
  # Requirements: 74.3, 74.5
  # ---------------------------------------------------------------------------

  @doc """
  Handles `[:finch, :request, :stop]` events for external HTTP calls.

  Logs latency for every outbound request and emits a warning alert when the
  call exceeds #{@slow_external_call_threshold_ms}ms (Req 74.3, 74.5).
  """
  def handle_finch_request_stop(
        _event,
        %{duration: duration},
        %{name: name} = metadata,
        _config
      ) do
    duration_ms = System.convert_time_unit(duration, :native, :millisecond)

    Logger.info("external_request",
      finch_name: name,
      host: Map.get(metadata, :host),
      duration_ms: duration_ms
    )

    if duration_ms > @slow_external_call_threshold_ms do
      Logger.warning("slow_external_call",
        finch_name: name,
        host: Map.get(metadata, :host),
        duration_ms: duration_ms,
        alert: :slow_external_call
      )
    end

    :ok
  end

  def handle_finch_request_stop(_event, _measurements, _metadata, _config), do: :ok

  @doc """
  Handles `[:finch, :request, :exception]` events for failed external HTTP calls.

  Logs the error details for observability.

  Requirements: 74.3
  """
  def handle_finch_request_exception(
        _event,
        _measurements,
        %{name: name, kind: kind, reason: reason} = metadata,
        _config
      ) do
    Logger.error("external_request_failed",
      finch_name: name,
      host: Map.get(metadata, :host),
      kind: kind,
      reason: inspect(reason)
    )
  end

  def handle_finch_request_exception(_event, _measurements, _metadata, _config), do: :ok

  # ---------------------------------------------------------------------------
  # Image processing metrics
  # ---------------------------------------------------------------------------

  @doc """
  Handles successful completion of a `Zeny.Workers.ProcessImage` job.

  Logs structured metrics including duration, resource_type, and attempt count.
  Ignores events from other workers.

  Requirements: 64.7
  """
  def handle_image_job_stop(
        _event,
        %{duration: duration},
        %{job: %{worker: "Elixir.Zeny.Workers.ProcessImage"} = job},
        _config
      ) do
    duration_ms = System.convert_time_unit(duration, :native, :millisecond)
    resource_type = Map.get(job.args, "resource_type", "user_avatar")

    Logger.info(
      "image_processing_completed resource_type=#{resource_type} duration_ms=#{duration_ms} attempt=#{job.attempt}"
    )
  end

  def handle_image_job_stop(_event, _measurements, _metadata, _config), do: :ok

  @doc """
  Handles failure of a `Zeny.Workers.ProcessImage` job.

  Logs structured error metrics including resource_type, error kind/reason,
  and attempt count. Ignores events from other workers.

  Requirements: 64.7
  """
  def handle_image_job_exception(
        _event,
        _measurements,
        %{job: %{worker: "Elixir.Zeny.Workers.ProcessImage"} = job, kind: kind, reason: reason},
        _config
      ) do
    resource_type = Map.get(job.args, "resource_type", "user_avatar")

    Logger.error(
      "image_processing_failed resource_type=#{resource_type} kind=#{kind} reason=#{inspect(reason)} attempt=#{job.attempt}"
    )
  end

  def handle_image_job_exception(_event, _measurements, _metadata, _config), do: :ok
end
