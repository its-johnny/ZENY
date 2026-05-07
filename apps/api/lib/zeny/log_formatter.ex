defmodule Zeny.LogFormatter do
  @moduledoc """
  Custom Erlang `:logger` formatter that emits log events as single-line JSON.

  Each log line contains:
  - `timestamp`  – ISO-8601 UTC timestamp
  - `level`      – debug | info | warning | error
  - `message`    – the log message string
  - `request_id` – propagated from Logger metadata (set by `RequestId` plug)
  - `trace_id`   – OpenTelemetry trace ID (set by `TraceContextPlug`); enables
                   correlated log/trace lookup in Jaeger, Grafana Tempo, etc.
  - `user_id`    – propagated from Logger metadata when available
  - `company_id` – propagated from Logger metadata when available
  - any extra metadata keys attached to the log call

  Sensitive values are already redacted upstream by `Zeny.LogFilter` before
  this formatter runs.

  ## Configuration

  In `config/prod.exs` (or `config/runtime.exs`):

      config :logger, :default_handler,
        formatter: {Zeny.LogFormatter, []}

  Requirements: 53.1, 53.3, 53.5
  """

  @behaviour :logger_formatter

  # ---------------------------------------------------------------------------
  # :logger_formatter callbacks
  # ---------------------------------------------------------------------------

  @impl :logger_formatter
  def check_config(_config), do: :ok

  @impl :logger_formatter
  def format(log_event, _config) do
    %{level: level, msg: msg, meta: meta} = log_event

    message = format_message(msg)
    timestamp = format_timestamp(Map.get(meta, :time))

    base = %{
      timestamp: timestamp,
      level: Atom.to_string(level),
      message: message
    }

    # Attach standard tracing metadata when present
    base
    |> maybe_put(:request_id, meta)
    |> maybe_put(:trace_id, meta)
    |> maybe_put(:user_id, meta)
    |> maybe_put(:company_id, meta)
    |> merge_extra_metadata(meta)
    |> Jason.encode!()
    |> then(&(&1 <> "\n"))
  rescue
    _ ->
      # Fallback: never crash the logger
      fallback_format(log_event)
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp format_message({:string, iodata}), do: IO.iodata_to_binary(iodata)

  defp format_message({:report, report}) when is_map(report) do
    case Jason.encode(report) do
      {:ok, json} -> json
      _ -> inspect(report)
    end
  end

  defp format_message({:report, report}) when is_list(report) do
    report |> Map.new() |> format_message()
  end

  defp format_message({format, args}) when is_binary(format) and is_list(args) do
    :io_lib.format(format, args) |> IO.iodata_to_binary()
  rescue
    _ -> format
  end

  defp format_message(other), do: inspect(other)

  defp format_timestamp(nil) do
    DateTime.utc_now() |> DateTime.to_iso8601()
  end

  defp format_timestamp(monotonic_time) when is_integer(monotonic_time) do
    # Erlang logger :time is in microseconds since epoch
    monotonic_time
    |> System.convert_time_unit(:microsecond, :millisecond)
    |> DateTime.from_unix!(:millisecond)
    |> DateTime.to_iso8601()
  rescue
    _ -> DateTime.utc_now() |> DateTime.to_iso8601()
  end

  # Attach a metadata key to the map only when it is present and non-nil.
  defp maybe_put(map, key, meta) do
    case Map.get(meta, key) do
      nil -> map
      value -> Map.put(map, key, to_string(value))
    end
  end

  # Merge a curated set of extra metadata keys that are useful for observability.
  @extra_keys ~w(module function line pid mfa)a

  defp merge_extra_metadata(map, meta) do
    Enum.reduce(@extra_keys, map, fn key, acc ->
      case Map.get(meta, key) do
        nil -> acc
        value -> Map.put(acc, key, format_meta_value(value))
      end
    end)
  end

  defp format_meta_value({m, f, a}) when is_atom(m) and is_atom(f) and is_integer(a) do
    "#{m}.#{f}/#{a}"
  end

  defp format_meta_value(pid) when is_pid(pid), do: inspect(pid)
  defp format_meta_value(value) when is_binary(value), do: value
  defp format_meta_value(value) when is_atom(value), do: Atom.to_string(value)
  defp format_meta_value(value), do: inspect(value)

  defp fallback_format(%{level: level, msg: msg}) do
    "#{level} #{inspect(msg)}\n"
  rescue
    _ -> "logger_formatter_error\n"
  end
end
