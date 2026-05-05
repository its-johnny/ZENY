defmodule ZenyWeb.Plugs.ForceSSLTest do
  @moduledoc """
  Unit tests for the ZenyWeb.Plugs.ForceSSL plug.

  Requirements: 25.1, 25.2
  """

  use ExUnit.Case, async: true

  import Plug.Conn
  import Plug.Test

  alias ZenyWeb.Plugs.ForceSSL

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp call_plug(conn) do
    ForceSSL.call(conn, ForceSSL.init([]))
  end

  # Enable force_ssl for the duration of a test, then restore the original value.
  defp with_force_ssl(enabled, fun) do
    original = Application.get_env(:zeny, :force_ssl, false)
    Application.put_env(:zeny, :force_ssl, enabled)

    try do
      fun.()
    after
      Application.put_env(:zeny, :force_ssl, original)
    end
  end

  # Build a plain HTTP connection (scheme: :http).
  defp http_conn(path, query \\ "") do
    conn = conn(:get, path)
    conn = %{conn | scheme: :http, query_string: query}
    conn
  end

  # Build an HTTPS connection (scheme: :https).
  defp https_conn(path) do
    conn = conn(:get, path)
    %{conn | scheme: :https}
  end

  # ---------------------------------------------------------------------------
  # 1. HTTP requests are redirected to HTTPS (Requirement 25.2)
  # ---------------------------------------------------------------------------

  test "redirects HTTP requests to HTTPS with 301" do
    with_force_ssl(true, fn ->
      conn = http_conn("/api/users") |> call_plug()

      assert conn.halted
      assert conn.status == 301
      [location] = get_resp_header(conn, "location")
      assert location =~ "https://"
    end)
  end

  test "redirect preserves the request path" do
    with_force_ssl(true, fn ->
      conn = http_conn("/some/deep/path") |> call_plug()

      [location] = get_resp_header(conn, "location")
      assert location =~ "/some/deep/path"
    end)
  end

  test "redirect preserves query string" do
    with_force_ssl(true, fn ->
      conn = http_conn("/search", "q=concerts&page=2") |> call_plug()

      [location] = get_resp_header(conn, "location")
      assert location =~ "?q=concerts&page=2"
    end)
  end

  test "redirect URL starts with https://" do
    with_force_ssl(true, fn ->
      conn = http_conn("/") |> call_plug()

      [location] = get_resp_header(conn, "location")
      assert String.starts_with?(location, "https://")
    end)
  end

  test "redirect halts the connection" do
    with_force_ssl(true, fn ->
      conn = http_conn("/") |> call_plug()

      assert conn.halted
    end)
  end

  # ---------------------------------------------------------------------------
  # 2. HTTPS requests pass through unchanged (Requirement 25.1)
  # ---------------------------------------------------------------------------

  test "does not redirect HTTPS requests" do
    with_force_ssl(true, fn ->
      conn = https_conn("/api/users") |> call_plug()

      refute conn.halted
      assert get_resp_header(conn, "location") == []
    end)
  end

  test "does not modify HTTPS connections" do
    with_force_ssl(true, fn ->
      conn = https_conn("/api/users") |> call_plug()

      assert conn.status == nil
    end)
  end

  # ---------------------------------------------------------------------------
  # 3. x-forwarded-proto: https is treated as HTTPS (load balancer / ingress)
  # ---------------------------------------------------------------------------

  test "does not redirect when x-forwarded-proto is https" do
    with_force_ssl(true, fn ->
      conn =
        http_conn("/api/users")
        |> put_req_header("x-forwarded-proto", "https")
        |> call_plug()

      refute conn.halted
      assert get_resp_header(conn, "location") == []
    end)
  end

  test "redirects when x-forwarded-proto is http" do
    with_force_ssl(true, fn ->
      conn =
        http_conn("/api/users")
        |> put_req_header("x-forwarded-proto", "http")
        |> call_plug()

      assert conn.halted
      assert conn.status == 301
    end)
  end

  # ---------------------------------------------------------------------------
  # 4. /health endpoint is NOT redirected (load balancer health checks)
  # ---------------------------------------------------------------------------

  test "does not redirect /health endpoint" do
    with_force_ssl(true, fn ->
      conn = http_conn("/health") |> call_plug()

      refute conn.halted
      assert get_resp_header(conn, "location") == []
    end)
  end

  test "/health endpoint passes through with no status change" do
    with_force_ssl(true, fn ->
      conn = http_conn("/health") |> call_plug()

      assert conn.status == nil
    end)
  end

  test "redirects paths that start with /health but are not exactly /health" do
    with_force_ssl(true, fn ->
      conn = http_conn("/health-check") |> call_plug()

      assert conn.halted
      assert conn.status == 301
    end)
  end

  # ---------------------------------------------------------------------------
  # 5. Redirect is disabled in non-production environments
  # ---------------------------------------------------------------------------

  test "does not redirect when force_ssl is false" do
    with_force_ssl(false, fn ->
      conn = http_conn("/api/users") |> call_plug()

      refute conn.halted
      assert get_resp_header(conn, "location") == []
    end)
  end

  test "does not redirect when force_ssl is not configured" do
    # Remove the config key entirely to test the default behaviour
    original = Application.get_env(:zeny, :force_ssl, :not_set)
    Application.delete_env(:zeny, :force_ssl)

    try do
      conn = http_conn("/api/users") |> call_plug()

      refute conn.halted
      assert get_resp_header(conn, "location") == []
    after
      if original != :not_set do
        Application.put_env(:zeny, :force_ssl, original)
      end
    end
  end

  # ---------------------------------------------------------------------------
  # 6. Redirect builds the correct HTTPS URL
  # ---------------------------------------------------------------------------

  test "redirect URL includes the host" do
    with_force_ssl(true, fn ->
      conn = %{http_conn("/path") | host: "api.zeny.es"} |> call_plug()

      [location] = get_resp_header(conn, "location")
      assert location == "https://api.zeny.es/path"
    end)
  end

  test "redirect URL includes path and query string together" do
    with_force_ssl(true, fn ->
      conn = %{http_conn("/events", "category=music") | host: "api.zeny.es"} |> call_plug()

      [location] = get_resp_header(conn, "location")
      assert location == "https://api.zeny.es/events?category=music"
    end)
  end

  test "redirect URL does not append ? when query string is empty" do
    with_force_ssl(true, fn ->
      conn = %{http_conn("/events") | host: "api.zeny.es"} |> call_plug()

      [location] = get_resp_header(conn, "location")
      assert location == "https://api.zeny.es/events"
      refute location =~ "?"
    end)
  end
end
