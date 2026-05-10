defmodule ZenyWeb.Plugs.IdempotencyTest do
  @moduledoc """
  Tests for the idempotency plug middleware.

  Requirements: 67.1, 67.2, 67.3
  """

  use ZenyWeb.ConnCase, async: false

  alias ZenyWeb.Plugs.Idempotency, as: IdempotencyPlug

  @prefix "test:plug:idem:#{System.os_time(:millisecond)}"

  defp unique_key(suffix), do: "#{@prefix}:#{suffix}:#{System.unique_integer([:positive])}"

  setup do
    on_exit(fn ->
      Zeny.Cache.invalidate_pattern("idempotency:#{@prefix}:*")
    end)

    :ok
  end

  describe "call/2" do
    test "passes through when no idempotency key header is present", %{conn: conn} do
      conn = IdempotencyPlug.call(conn, [])
      refute conn.halted
    end

    test "passes through with empty idempotency key header", %{conn: conn} do
      conn =
        conn
        |> put_req_header("idempotency-key", "")
        |> IdempotencyPlug.call([])

      refute conn.halted
    end

    test "allows first request with new idempotency key", %{conn: conn} do
      key = unique_key("new")

      conn =
        conn
        |> put_req_header("idempotency-key", key)
        |> IdempotencyPlug.call([])

      refute conn.halted
    end

    test "returns cached response for duplicate idempotency key", %{conn: conn} do
      key = unique_key("cached")

      # Pre-store a response for this key
      Zeny.Idempotency.reserve(key)
      Zeny.Idempotency.store_response(key, %{
        "status_code" => 200,
        "body" => Jason.encode!(%{data: %{id: "123"}})
      })

      conn =
        conn
        |> put_req_header("idempotency-key", key)
        |> IdempotencyPlug.call([])

      assert conn.halted
      assert conn.status == 200
      assert get_resp_header(conn, "x-idempotent-replayed") == ["true"]

      body = Jason.decode!(conn.resp_body)
      assert body["data"]["id"] == "123"
    end

    test "returns 409 when request is already in-flight", %{conn: conn} do
      key = unique_key("inflight")

      # Reserve the key (simulates in-flight request)
      Zeny.Idempotency.reserve(key)

      conn =
        conn
        |> put_req_header("idempotency-key", key)
        |> IdempotencyPlug.call([])

      assert conn.halted
      assert conn.status == 409

      body = Jason.decode!(conn.resp_body)
      assert hd(body["errors"])["extensions"]["code"] == "CONFLICT"
    end
  end
end
