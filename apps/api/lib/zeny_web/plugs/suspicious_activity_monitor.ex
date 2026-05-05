defmodule ZenyWeb.Plugs.SuspiciousActivityMonitor do
  @moduledoc """
  Plug that monitors for suspicious access patterns and temporarily blocks
  IPs that exhibit bulk data extraction behavior.

  Tracks rapid sequential requests per IP using Redis and blocks IPs that
  exceed configurable thresholds.

  Thresholds (configurable via opts):
  - `rapid_request_threshold`: requests in a short window that triggers a warning (default: 50)
  - `rapid_request_window_ms`: window for rapid request detection in ms (default: 10_000)
  - `block_threshold`: requests that triggers a temporary IP block (default: 200)
  - `block_window_ms`: window for block detection in ms (default: 60_000)
  - `block_duration_seconds`: how long to block the IP in seconds (default: 900)

  Redis keys:
  - Request counter: `"suspicious:requests:{ip}"` — tracks request count in the block window
  - Block flag: `"suspicious:blocked:{ip}"` — set when IP is blocked, TTL = block_duration_seconds

  Requirements: 26.6, 26.7
  """

  @behaviour Plug

  require Logger

  import Plug.Conn

  @impl Plug
  def init(opts) do
    %{
      rapid_request_threshold: Keyword.get(opts, :rapid_request_threshold, 50),
      rapid_request_window_ms: Keyword.get(opts, :rapid_request_window_ms, 10_000),
      block_threshold: Keyword.get(opts, :block_threshold, 200),
      block_window_ms: Keyword.get(opts, :block_window_ms, 60_000),
      block_duration_seconds: Keyword.get(opts, :block_duration_seconds, 900),
      skip: Keyword.get(opts, :skip, false)
    }
  end

  @impl Plug
  def call(conn, %{skip: true}), do: conn

  def call(conn, opts) do
    ip = get_ip(conn)
    block_key = "suspicious:blocked:#{ip}"
    counter_key = "suspicious:requests:#{ip}"

    case Zeny.Cache.get(block_key) do
      {:ok, _} ->
        Logger.warning("SuspiciousActivityMonitor: blocked IP #{ip} attempted access")

        conn
        |> send_resp(403, "Forbidden")
        |> halt()

      {:error, :not_found} ->
        window_seconds = div(opts.block_window_ms, 1000)
        count = increment_counter(counter_key, window_seconds)
        check_thresholds(conn, ip, count, block_key, opts)
    end
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp check_thresholds(conn, ip, count, block_key, opts) do
    cond do
      count >= opts.block_threshold ->
        Zeny.Cache.set(block_key, true, opts.block_duration_seconds)

        Logger.warning(
          "SuspiciousActivityMonitor: IP #{ip} blocked for #{opts.block_duration_seconds}s " <>
            "after #{count} requests in #{div(opts.block_window_ms, 1000)}s window " <>
            "(bulk data extraction suspected)"
        )

        conn
        |> send_resp(403, "Forbidden")
        |> halt()

      count >= opts.rapid_request_threshold ->
        Logger.warning(
          "SuspiciousActivityMonitor: suspicious rapid requests from IP #{ip} " <>
            "(#{count} requests in window, threshold: #{opts.rapid_request_threshold})"
        )

        conn

      true ->
        conn
    end
  end

  defp increment_counter(key, window_seconds) do
    case Zeny.Cache.get(key) do
      {:ok, count} when is_integer(count) ->
        new_count = count + 1
        Zeny.Cache.set(key, new_count, window_seconds)
        new_count

      _ ->
        Zeny.Cache.set(key, 1, window_seconds)
        1
    end
  end

  defp get_ip(conn) do
    conn.remote_ip
    |> :inet.ntoa()
    |> to_string()
  end
end
