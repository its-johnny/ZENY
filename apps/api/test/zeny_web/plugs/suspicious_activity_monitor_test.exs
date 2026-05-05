defmodule ZenyWeb.Plugs.SuspiciousActivityMonitorTest do
  @moduledoc """
  Unit tests for the ZenyWeb.Plugs.SuspiciousActivityMonitor plug.

  Requirements: 26.6, 26.7
  """

  use ExUnit.Case, async: false

  import Plug.Conn
  import Plug.Test

  alias ZenyWeb.Plugs.SuspiciousActivityMonitor

  # Clean up Redis keys before each test to avoid cross-test interference
  setup do
    # Use a unique IP per test to avoid interference
    test_id = System.unique_integer([:positive])
    ip = "10.#{rem(test_id, 256)}.#{rem(div(test_id, 256), 256)}.#{rem(div(test_id, 65536), 256)}"

    on_exit(fn ->
      Zeny.Cache.delete("suspicious:requests:#{ip}")
      Zeny.Cache.delete("suspicious:blocked:#{ip}")
    end)

    {:ok, ip: ip}
  end

  defp build_conn_with_ip(ip_string) do
    # Parse the IP string into a tuple for remote_ip
    {:ok, ip_tuple} = ip_string |> String.to_charlist() |> :inet.parse_address()

    conn(:get, "/")
    |> Map.put(:remote_ip, ip_tuple)
  end

  defp call_plug(conn, opts) do
    SuspiciousActivityMonitor.call(conn, SuspiciousActivityMonitor.init(opts))
  end

  # ---------------------------------------------------------------------------
  # 1. skip: true bypasses the plug entirely
  # ---------------------------------------------------------------------------

  test "skip: true bypasses the plug", %{ip: ip} do
    conn = build_conn_with_ip(ip)
    result = call_plug(conn, skip: true)

    refute result.halted
  end

  # ---------------------------------------------------------------------------
  # 2. Normal requests pass through
  # ---------------------------------------------------------------------------

  test "requests below thresholds pass through", %{ip: ip} do
    conn = build_conn_with_ip(ip)

    result =
      call_plug(conn,
        rapid_request_threshold: 10,
        block_threshold: 20,
        rapid_request_window_ms: 10_000,
        block_window_ms: 60_000,
        block_duration_seconds: 900
      )

    refute result.halted
  end

  # ---------------------------------------------------------------------------
  # 3. Rapid request threshold triggers a warning but does not block
  # ---------------------------------------------------------------------------

  test "exceeding rapid_request_threshold logs warning but does not block", %{ip: ip} do
    conn = build_conn_with_ip(ip)

    opts = [
      rapid_request_threshold: 3,
      block_threshold: 10,
      rapid_request_window_ms: 10_000,
      block_window_ms: 60_000,
      block_duration_seconds: 900
    ]

    # Make 3 requests to reach the rapid threshold
    call_plug(conn, opts)
    call_plug(conn, opts)
    result = call_plug(conn, opts)

    # Should pass through (not blocked), just a warning
    refute result.halted
  end

  # ---------------------------------------------------------------------------
  # 4. Block threshold triggers a 403 and sets the block flag
  # ---------------------------------------------------------------------------

  test "exceeding block_threshold returns 403 and halts", %{ip: ip} do
    conn = build_conn_with_ip(ip)

    opts = [
      rapid_request_threshold: 2,
      block_threshold: 5,
      rapid_request_window_ms: 10_000,
      block_window_ms: 60_000,
      block_duration_seconds: 900
    ]

    # Make requests up to the block threshold
    for _ <- 1..4, do: call_plug(conn, opts)

    # The 5th request should trigger the block
    result = call_plug(conn, opts)

    assert result.halted
    assert result.status == 403
  end

  test "after block threshold is hit, block flag is set in Redis", %{ip: ip} do
    conn = build_conn_with_ip(ip)

    opts = [
      rapid_request_threshold: 2,
      block_threshold: 3,
      rapid_request_window_ms: 10_000,
      block_window_ms: 60_000,
      block_duration_seconds: 900
    ]

    # Trigger the block
    for _ <- 1..3, do: call_plug(conn, opts)

    # Block flag should now be set in Redis
    assert {:ok, _} = Zeny.Cache.get("suspicious:blocked:#{ip}")
  end

  # ---------------------------------------------------------------------------
  # 5. Blocked IP is rejected immediately on subsequent requests
  # ---------------------------------------------------------------------------

  test "blocked IP is rejected with 403 on subsequent requests", %{ip: ip} do
    # Manually set the block flag
    Zeny.Cache.set("suspicious:blocked:#{ip}", true, 900)

    conn = build_conn_with_ip(ip)
    result = call_plug(conn, [])

    assert result.halted
    assert result.status == 403
  end

  # ---------------------------------------------------------------------------
  # 6. Different IPs have independent counters
  # ---------------------------------------------------------------------------

  test "different IPs have independent counters", %{ip: ip} do
    ip_b = "192.168.99.99"

    on_exit(fn ->
      Zeny.Cache.delete("suspicious:requests:#{ip_b}")
      Zeny.Cache.delete("suspicious:blocked:#{ip_b}")
    end)

    conn_a = build_conn_with_ip(ip)
    conn_b = build_conn_with_ip(ip_b)

    opts = [
      rapid_request_threshold: 2,
      block_threshold: 3,
      rapid_request_window_ms: 10_000,
      block_window_ms: 60_000,
      block_duration_seconds: 900
    ]

    # Exhaust and block IP A
    for _ <- 1..3, do: call_plug(conn_a, opts)

    # IP B should still pass through
    result_b = call_plug(conn_b, opts)
    refute result_b.halted
  end

  # ---------------------------------------------------------------------------
  # 7. Counter increments correctly across multiple requests
  # ---------------------------------------------------------------------------

  test "counter increments with each request", %{ip: ip} do
    conn = build_conn_with_ip(ip)

    opts = [
      rapid_request_threshold: 100,
      block_threshold: 200,
      rapid_request_window_ms: 10_000,
      block_window_ms: 60_000,
      block_duration_seconds: 900
    ]

    # Make 3 requests
    call_plug(conn, opts)
    call_plug(conn, opts)
    call_plug(conn, opts)

    # Counter should be 3
    assert {:ok, 3} = Zeny.Cache.get("suspicious:requests:#{ip}")
  end

  # ---------------------------------------------------------------------------
  # 8. Default opts are applied when none are provided
  # ---------------------------------------------------------------------------

  test "default opts are applied when none are provided", %{ip: ip} do
    conn = build_conn_with_ip(ip)
    opts = SuspiciousActivityMonitor.init([])

    assert opts.rapid_request_threshold == 50
    assert opts.rapid_request_window_ms == 10_000
    assert opts.block_threshold == 200
    assert opts.block_window_ms == 60_000
    assert opts.block_duration_seconds == 900
    assert opts.skip == false

    # Should pass through with default opts (single request)
    result = SuspiciousActivityMonitor.call(conn, opts)
    refute result.halted
  end
end
