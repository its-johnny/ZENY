defmodule ZenyWeb.Plugs.RequestIdTest do
  @moduledoc """
  Unit tests for ZenyWeb.Plugs.RequestId.

  Covers:
  - Request ID generation when no header is present
  - Request ID propagation when a valid X-Request-ID header is supplied
  - Rejection of oversized or non-printable header values (generates a new ID)
  - Response header is always set
  - Logger metadata is populated with request_id

  Requirements: 20.7, 53.2
  """

  use ExUnit.Case, async: true

  import Plug.Conn

  alias ZenyWeb.Plugs.RequestId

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
    RequestId.call(conn, RequestId.init([]))
  end

  # ---------------------------------------------------------------------------
  # Request ID generation
  # ---------------------------------------------------------------------------

  describe "request ID generation" do
    test "generates a request ID when no X-Request-ID header is present" do
      conn = build_conn() |> call()

      request_id = conn.assigns[:request_id]
      assert is_binary(request_id)
      assert byte_size(request_id) > 0
    end

    test "generated ID is a 32-character lowercase hex string" do
      conn = build_conn() |> call()

      request_id = conn.assigns[:request_id]
      assert String.match?(request_id, ~r/^[0-9a-f]{32}$/)
    end

    test "each request gets a unique ID" do
      id1 = build_conn() |> call() |> Map.get(:assigns) |> Map.get(:request_id)
      id2 = build_conn() |> call() |> Map.get(:assigns) |> Map.get(:request_id)

      refute id1 == id2
    end
  end

  # ---------------------------------------------------------------------------
  # Request ID propagation
  # ---------------------------------------------------------------------------

  describe "request ID propagation" do
    test "reuses a valid X-Request-ID header value" do
      incoming_id = "my-custom-request-id-12345"
      conn = build_conn([{"x-request-id", incoming_id}]) |> call()

      assert conn.assigns[:request_id] == incoming_id
    end

    test "reuses a valid UUID-format X-Request-ID" do
      uuid = "550e8400-e29b-41d4-a716-446655440000"
      conn = build_conn([{"x-request-id", uuid}]) |> call()

      assert conn.assigns[:request_id] == uuid
    end

    test "generates a new ID when X-Request-ID exceeds 200 characters" do
      long_id = String.duplicate("a", 201)
      conn = build_conn([{"x-request-id", long_id}]) |> call()

      refute conn.assigns[:request_id] == long_id
      assert byte_size(conn.assigns[:request_id]) == 32
    end

    test "generates a new ID when X-Request-ID contains non-printable ASCII" do
      # Include a null byte — not printable ASCII
      bad_id = "valid-prefix\x00suffix"
      conn = build_conn([{"x-request-id", bad_id}]) |> call()

      refute conn.assigns[:request_id] == bad_id
      assert String.match?(conn.assigns[:request_id], ~r/^[0-9a-f]{32}$/)
    end

    test "accepts a 200-character ID (boundary)" do
      boundary_id = String.duplicate("a", 200)
      conn = build_conn([{"x-request-id", boundary_id}]) |> call()

      assert conn.assigns[:request_id] == boundary_id
    end
  end

  # ---------------------------------------------------------------------------
  # Response header
  # ---------------------------------------------------------------------------

  describe "response header" do
    test "sets X-Request-ID response header" do
      conn = build_conn() |> call()

      [response_id] = get_resp_header(conn, "x-request-id")
      assert response_id == conn.assigns[:request_id]
    end

    test "echoes the incoming X-Request-ID in the response header" do
      incoming_id = "trace-abc-123"
      conn = build_conn([{"x-request-id", incoming_id}]) |> call()

      [response_id] = get_resp_header(conn, "x-request-id")
      assert response_id == incoming_id
    end
  end

  # ---------------------------------------------------------------------------
  # Logger metadata
  # ---------------------------------------------------------------------------

  describe "Logger metadata" do
    test "injects request_id into Logger metadata" do
      # Clear any existing metadata from previous tests
      Logger.metadata([])

      conn = build_conn() |> call()

      metadata = Logger.metadata()
      assert Keyword.get(metadata, :request_id) == conn.assigns[:request_id]
    end

    test "Logger metadata request_id matches response header" do
      Logger.metadata([])

      conn = build_conn() |> call()

      [header_id] = get_resp_header(conn, "x-request-id")
      metadata_id = Logger.metadata() |> Keyword.get(:request_id)

      assert metadata_id == header_id
    end
  end
end
