defmodule Zeny.TelemetryHandler do
  @moduledoc "Attaches telemetry handlers for Phoenix requests, Ecto queries, and Oban jobs."

  require Logger

  def attach do
    :telemetry.attach(
      "zeny-phoenix-request-stop",
      [:phoenix, :router_dispatch, :stop],
      &__MODULE__.handle_request_stop/4,
      nil
    )

    :telemetry.attach(
      "zeny-ecto-query",
      [:zeny, :repo, :query],
      &__MODULE__.handle_ecto_query/4,
      nil
    )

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

  def handle_request_stop(_event, %{duration: duration}, %{conn: conn}, _config) do
    duration_ms = System.convert_time_unit(duration, :native, :millisecond)

    Logger.info("request",
      method: conn.method,
      path: conn.request_path,
      status: conn.status,
      duration_ms: duration_ms
    )
  end

  def handle_request_stop(_event, _measurements, _metadata, _config), do: :ok

  def handle_ecto_query(_event, %{total_time: total_time} = _measurements, metadata, _config) do
    duration_ms = System.convert_time_unit(total_time, :native, :millisecond)

    if duration_ms > 1000 do
      Logger.warning("slow_query",
        query: metadata[:query],
        duration_ms: duration_ms,
        source: metadata[:source]
      )
    end
  end

  def handle_ecto_query(_event, _measurements, _metadata, _config), do: :ok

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
