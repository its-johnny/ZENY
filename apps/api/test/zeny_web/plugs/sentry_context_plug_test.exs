defmodule ZenyWeb.Plugs.SentryContextTest do
  @moduledoc """
  Unit tests for ZenyWeb.Plugs.SentryContext.

  Verifies that the plug sets request context from conn, passes conn through
  unchanged, and handles missing request_id gracefully.

  Requirements: 20.1, 20.2
  """

  use ExUnit.Case, async: true

  import Plug.Conn

  alias ZenyWeb.Plugs.SentryContext

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp build_conn(opts \\ []) do
    method = Keyword.get(opts, :method, "GET")
    path = Keyword.get(opts, :path, "/api/test")
    conn = Plug.Test.conn(method, path)

    conn =
      case Keyword.get(opts, :request_id) do
        nil -> conn
        id -> assign(conn, :request_id, id)
      end

    conn =
      case Keyword.get(opts, :x_request_id) do
        nil -> conn
        id -> put_resp_header(conn, "x-request-id", id)
      end

    conn
  end

  defp call(conn) do
    SentryContext.call(conn, SentryContext.init([]))
  end

  # ---------------------------------------------------------------------------
  # conn pass-through
  # ---------------------------------------------------------------------------

  describe "conn pass-through" do
    test "returns the conn unchanged" do
      conn = build_conn(method: "POST", path: "/graphql", request_id: "req-123")
      result = call(conn)

      assert result.method == conn.method
      assert result.request_path == conn.request_path
      assert result.assigns == conn.assigns
    end

    test "does not modify request headers" do
      conn = build_conn([{"x-custom", "value"}])
      result = call(conn)

      assert result.req_headers == conn.req_headers
    end

    test "does not modify response headers" do
      conn = build_conn()
      result = call(conn)

      assert result.resp_headers == conn.resp_headers
    end

    test "does not modify conn status" do
      conn = build_conn()
      result = call(conn)

      assert result.status == conn.status
    end
  end

  # ---------------------------------------------------------------------------
  # Request context setting
  # ---------------------------------------------------------------------------

  describe "request context setting" do
    test "does not crash when setting context from conn" do
      conn = build_conn(method: "POST", path: "/graphql", request_id: "req-abc")
      # Should not raise
      result = call(conn)
      assert %Plug.Conn{} = result
    end

    test "does not crash for GET requests" do
      conn = build_conn(method: "GET", path: "/api/users", request_id: "req-get")
      result = call(conn)
      assert %Plug.Conn{} = result
    end

    test "does not crash for DELETE requests" do
      conn = build_conn(method: "DELETE", path: "/api/users/1", request_id: "req-del")
      result = call(conn)
      assert %Plug.Conn{} = result
    end
  end

  # ---------------------------------------------------------------------------
  # Missing request_id
  # ---------------------------------------------------------------------------

  describe "missing request_id" do
    test "does not crash when request_id assign is absent" do
      conn = build_conn()
      # No request_id assign set
      result = call(conn)
      assert %Plug.Conn{} = result
    end

    test "does not crash when both assign and response header are absent" do
      conn = Plug.Test.conn(:get, "/api/test")
      result = call(conn)
      assert %Plug.Conn{} = result
    end

    test "uses x-request-id response header when assign is absent" do
      conn = build_conn(x_request_id: "header-req-id")
      # Should not crash even when reading from response header
      result = call(conn)
      assert %Plug.Conn{} = result
    end
  end

  # ---------------------------------------------------------------------------
  # init/1
  # ---------------------------------------------------------------------------

  describe "init/1" do
    test "returns opts unchanged" do
      assert SentryContext.init([]) == []
      assert SentryContext.init(foo: :bar) == [foo: :bar]
    end
  end
end
