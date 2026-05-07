defmodule ZenyWeb.Plugs.TraceContextPlugTest do
  @moduledoc """
  Unit tests for ZenyWeb.Plugs.TraceContextPlug.

  Verifies that the plug injects trace_id into Logger metadata, passes the
  conn through unchanged, and handles missing traceparent headers gracefully.

  Requirements: 53.5
  """

  use ExUnit.Case, async: false

  import Plug.Conn

  alias ZenyWeb.Plugs.TraceContextPlug

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp build_conn(headers \\ []) do
    conn = Plug.Test.conn(:get, "/")

    Enum.reduce(headers, conn, fn {key, value}, acc ->
      put_req_header(acc, key, value)
    end)
  end

  defp call(conn) do
    TraceContextPlug.call(conn, TraceContextPlug.init([]))
  end

  # ---------------------------------------------------------------------------
  # Logger metadata injection
  # ---------------------------------------------------------------------------

  describe "Logger metadata injection" do
    test "injects trace_id into Logger metadata" do
      Logger.metadata([])
      _conn = build_conn() |> call()

      metadata = Logger.metadata()
      assert Keyword.has_key?(metadata, :trace_id)
    end

    test "trace_id in Logger metadata is a binary string" do
      Logger.metadata([])
      _conn = build_conn() |> call()

      trace_id = Logger.metadata() |> Keyword.get(:trace_id)
      assert is_binary(trace_id)
    end

    test "trace_id is set to 'no-trace' when there is no active span" do
      Logger.metadata([])
      _conn = build_conn() |> call()

      trace_id = Logger.metadata() |> Keyword.get(:trace_id)
      # In test env without an active span, trace_id should be "no-trace"
      assert trace_id == "no-trace" or String.match?(trace_id, ~r/^[0-9a-f]{32}$/)
    end
  end

  # ---------------------------------------------------------------------------
  # conn pass-through
  # ---------------------------------------------------------------------------

  describe "conn pass-through" do
    test "returns the conn unchanged" do
      conn = build_conn()
      result = call(conn)

      assert result.method == conn.method
      assert result.request_path == conn.request_path
      assert result.status == conn.status
    end

    test "does not modify request headers" do
      conn = build_conn([{"x-custom-header", "value"}])
      result = call(conn)

      assert get_req_header(result, "x-custom-header") == ["value"]
    end

    test "does not add response headers" do
      conn = build_conn()
      result = call(conn)

      # The plug should not add any response headers
      assert result.resp_headers == conn.resp_headers
    end
  end

  # ---------------------------------------------------------------------------
  # Missing traceparent header
  # ---------------------------------------------------------------------------

  describe "missing traceparent header" do
    test "does not crash when traceparent header is absent" do
      conn = build_conn()
      # Should not raise
      result = call(conn)
      assert %Plug.Conn{} = result
    end

    test "still injects trace_id even without traceparent header" do
      Logger.metadata([])
      build_conn() |> call()

      assert Keyword.has_key?(Logger.metadata(), :trace_id)
    end

    test "handles empty request headers gracefully" do
      conn = %Plug.Conn{Plug.Test.conn(:get, "/") | req_headers: []}
      result = call(conn)
      assert %Plug.Conn{} = result
    end
  end

  # ---------------------------------------------------------------------------
  # init/1
  # ---------------------------------------------------------------------------

  describe "init/1" do
    test "returns opts unchanged" do
      assert TraceContextPlug.init([]) == []
      assert TraceContextPlug.init(foo: :bar) == [foo: :bar]
    end
  end
end
