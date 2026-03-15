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
end
