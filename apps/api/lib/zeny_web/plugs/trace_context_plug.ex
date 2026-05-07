defmodule ZenyWeb.Plugs.TraceContextPlug do
  @moduledoc """
  Extracts W3C TraceContext headers from incoming requests and injects the
  current trace ID into Logger metadata so every log line emitted during the
  request includes a `trace_id` field for correlated log/trace lookup.

  Also sets standard HTTP span attributes on the active OpenTelemetry span so
  that traces carry useful request context.

  ## W3C TraceContext propagation

  The plug calls `:otel_propagator_text_map.extract/1` with the raw request
  headers. When an upstream service (e.g. an API gateway or another
  microservice) sends a `traceparent` header the incoming trace context is
  restored, linking this service's spans to the upstream trace.

  ## Logger correlation

  After extraction the current span's trace ID is formatted as a 32-character
  lowercase hex string and stored under the `:trace_id` key in Logger metadata.
  `Zeny.LogFormatter` already includes arbitrary metadata keys, so the
  `trace_id` will appear automatically in every JSON log line for the request.

  Requirements: 53.5
  """

  import Plug.Conn
  require Logger
  require OpenTelemetry.Tracer, as: Tracer

  @behaviour Plug

  @impl Plug
  def init(opts), do: opts

  @impl Plug
  def call(conn, _opts) do
    # Restore upstream trace context from W3C traceparent / tracestate headers.
    :otel_propagator_text_map.extract(conn.req_headers)

    # Inject trace ID into Logger metadata for correlated logging.
    trace_id = current_trace_id()
    Logger.metadata(trace_id: trace_id)

    # Annotate the active span with HTTP request attributes.
    Tracer.set_attributes(%{
      "http.method" => conn.method,
      "net.peer.ip" => format_ip(conn.remote_ip),
      "http.user_agent" => get_req_header(conn, "user-agent") |> List.first() || ""
    })

    conn
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  # Returns the trace ID of the current span as a 32-char lowercase hex string,
  # or "no-trace" when there is no active span.
  defp current_trace_id do
    case OpenTelemetry.Tracer.current_span_ctx() do
      :undefined ->
        "no-trace"

      ctx ->
        ctx
        |> OpenTelemetry.Span.trace_id()
        |> format_trace_id()
    end
  end

  defp format_trace_id(trace_id) when is_integer(trace_id) do
    trace_id
    |> Integer.to_string(16)
    |> String.downcase()
    |> String.pad_leading(32, "0")
  end

  defp format_trace_id(_), do: "no-trace"

  defp format_ip(ip) when is_tuple(ip) do
    ip |> Tuple.to_list() |> Enum.join(".")
  end

  defp format_ip(_), do: "unknown"
end
