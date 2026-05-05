defmodule ZenyWeb.Plugs.RateLimitTest do
  @moduledoc """
  Unit tests for the ZenyWeb.Plugs.RateLimit plug.

  Requirements: 17.1, 17.2, 17.3, 17.4, 17.5
  """

  use ExUnit.Case, async: false

  import Plug.Conn
  import Plug.Test

  alias Zeny.Auth.Tokens
  alias Zeny.Accounts
  alias ZenyWeb.Plugs.RateLimit

  # Start the ETS rate limiter once for this test module.
  # Each test resets the ETS table by using unique bucket names.
  setup_all do
    case Zeny.TestRateLimiter.start_link(clean_period: :timer.minutes(10)) do
      {:ok, _pid} -> :ok
      {:error, {:already_started, _pid}} -> :ok
    end

    :ok
  end

  # Use a unique bucket per test to avoid cross-test interference
  setup context do
    bucket = "test_#{context.test |> to_string() |> :erlang.phash2()}"
    {:ok, bucket: bucket}
  end

  defp build_conn_with_ip(ip_tuple \\ {127, 0, 0, 1}) do
    conn(:get, "/")
    |> Map.put(:remote_ip, ip_tuple)
  end

  defp build_conn_with_token(token, ip_tuple \\ {127, 0, 0, 1}) do
    conn(:get, "/")
    |> Map.put(:remote_ip, ip_tuple)
    |> put_req_header("authorization", "Bearer #{token}")
  end

  defp call_plug(conn, opts) do
    RateLimit.call(conn, RateLimit.init(opts))
  end

  # ---------------------------------------------------------------------------
  # 1. Requests within limit pass through with correct headers
  # ---------------------------------------------------------------------------

  test "requests within limit pass through with correct rate limit headers", %{bucket: bucket} do
    conn = build_conn_with_ip()
    result = call_plug(conn, limit: 10, window: 60_000, bucket: bucket)

    refute result.halted
    assert get_resp_header(result, "x-ratelimit-limit") == ["10"]
    assert get_resp_header(result, "x-ratelimit-remaining") == ["9"]
    assert [reset_str] = get_resp_header(result, "x-ratelimit-reset")
    assert String.to_integer(reset_str) > System.os_time(:second)
  end

  test "remaining header decrements with each request", %{bucket: bucket} do
    conn = build_conn_with_ip({10, 0, 0, 1})

    result1 = call_plug(conn, limit: 5, window: 60_000, bucket: bucket)
    result2 = call_plug(conn, limit: 5, window: 60_000, bucket: bucket)
    result3 = call_plug(conn, limit: 5, window: 60_000, bucket: bucket)

    assert get_resp_header(result1, "x-ratelimit-remaining") == ["4"]
    assert get_resp_header(result2, "x-ratelimit-remaining") == ["3"]
    assert get_resp_header(result3, "x-ratelimit-remaining") == ["2"]
  end

  # ---------------------------------------------------------------------------
  # 2. Request exceeding limit returns 429 with retry-after header
  # ---------------------------------------------------------------------------

  test "request exceeding limit returns 429 with retry-after header", %{bucket: bucket} do
    conn = build_conn_with_ip({10, 0, 0, 2})
    opts = [limit: 2, window: 60_000, bucket: bucket]

    # Exhaust the limit
    call_plug(conn, opts)
    call_plug(conn, opts)

    # This one should be denied
    result = call_plug(conn, opts)

    assert result.halted
    assert result.status == 429
    assert get_resp_header(result, "retry-after") == ["60"]
  end

  test "retry-after header reflects the window in seconds", %{bucket: bucket} do
    conn = build_conn_with_ip({10, 0, 0, 3})
    window_ms = 300_000
    opts = [limit: 1, window: window_ms, bucket: bucket]

    call_plug(conn, opts)
    result = call_plug(conn, opts)

    assert result.halted
    assert get_resp_header(result, "retry-after") == [to_string(div(window_ms, 1000))]
  end

  # ---------------------------------------------------------------------------
  # 3. IP-based limiting: unauthenticated requests use IP as identifier
  # ---------------------------------------------------------------------------

  test "unauthenticated requests from different IPs have independent counters", %{bucket: bucket} do
    conn_a = build_conn_with_ip({192, 168, 1, 1})
    conn_b = build_conn_with_ip({192, 168, 1, 2})
    opts = [limit: 2, window: 60_000, bucket: bucket]

    # Exhaust limit for IP A
    call_plug(conn_a, opts)
    call_plug(conn_a, opts)
    denied = call_plug(conn_a, opts)

    # IP B should still be allowed
    allowed = call_plug(conn_b, opts)

    assert denied.halted
    assert denied.status == 429
    refute allowed.halted
  end

  # ---------------------------------------------------------------------------
  # 4. User-based limiting: authenticated requests use user_id as identifier
  # ---------------------------------------------------------------------------

  @tag :integration
  test "authenticated requests use user_id as identifier, not IP", %{bucket: bucket} do
    # Register two users and generate tokens
    {:ok, user_a} =
      Accounts.register_user(%{
        email: "rate_test_a_#{System.unique_integer()}@example.com",
        username: "rate_user_a#{System.unique_integer([:positive])}",
        password: "Password1"
      })

    {:ok, user_b} =
      Accounts.register_user(%{
        email: "rate_test_b_#{System.unique_integer()}@example.com",
        username: "rate_user_b#{System.unique_integer([:positive])}",
        password: "Password1"
      })

    {:ok, token_a, _} = Tokens.generate_access_token(user_a)
    {:ok, token_b, _} = Tokens.generate_access_token(user_b)

    # Both users share the same IP
    same_ip = {10, 10, 10, 10}
    conn_a = build_conn_with_token(token_a, same_ip)
    conn_b = build_conn_with_token(token_b, same_ip)
    opts = [limit: 2, authenticated_limit: 2, window: 60_000, bucket: bucket]

    # Exhaust user_a's limit
    call_plug(conn_a, opts)
    call_plug(conn_a, opts)
    denied_a = call_plug(conn_a, opts)

    # user_b should still be allowed (different user_id bucket)
    allowed_b = call_plug(conn_b, opts)

    assert denied_a.halted
    assert denied_a.status == 429
    refute allowed_b.halted
  end

  # ---------------------------------------------------------------------------
  # 5. Different buckets don't interfere with each other
  # ---------------------------------------------------------------------------

  test "different buckets have independent counters for the same IP", %{bucket: bucket} do
    conn = build_conn_with_ip({172, 16, 0, 1})
    bucket_a = "#{bucket}_a"
    bucket_b = "#{bucket}_b"
    opts_a = [limit: 2, window: 60_000, bucket: bucket_a]
    opts_b = [limit: 2, window: 60_000, bucket: bucket_b]

    # Exhaust bucket_a
    call_plug(conn, opts_a)
    call_plug(conn, opts_a)
    denied_a = call_plug(conn, opts_a)

    # bucket_b should be unaffected
    allowed_b = call_plug(conn, opts_b)

    assert denied_a.halted
    refute allowed_b.halted
  end

  # ---------------------------------------------------------------------------
  # 6. Authenticated users get higher limits than unauthenticated
  # ---------------------------------------------------------------------------

  @tag :integration
  test "authenticated users get higher limits than unauthenticated", %{bucket: bucket} do
    {:ok, user} =
      Accounts.register_user(%{
        email: "rate_auth_#{System.unique_integer()}@example.com",
        username: "rate_auth#{System.unique_integer([:positive])}",
        password: "Password1"
      })

    {:ok, token, _} = Tokens.generate_access_token(user)

    unauth_conn = build_conn_with_ip({10, 20, 30, 40})
    auth_conn = build_conn_with_token(token, {10, 20, 30, 41})

    # Unauthenticated: limit 3, authenticated: limit 6
    unauth_opts = [limit: 3, authenticated_limit: 6, window: 60_000, bucket: bucket]

    # Exhaust unauthenticated limit
    call_plug(unauth_conn, unauth_opts)
    call_plug(unauth_conn, unauth_opts)
    call_plug(unauth_conn, unauth_opts)
    denied_unauth = call_plug(unauth_conn, unauth_opts)

    # Authenticated user should still have capacity (limit is 6)
    for _ <- 1..6, do: call_plug(auth_conn, unauth_opts)
    denied_auth = call_plug(auth_conn, unauth_opts)

    assert denied_unauth.halted
    assert denied_unauth.status == 429
    assert denied_auth.halted
    assert denied_auth.status == 429
    # Authenticated user was allowed 6 requests vs 3 for unauthenticated
    assert get_resp_header(denied_auth, "x-ratelimit-limit") == ["6"]
    assert get_resp_header(denied_unauth, "x-ratelimit-limit") == ["3"]
  end

  # ---------------------------------------------------------------------------
  # 7. SUPERADMIN users get highest limits
  # ---------------------------------------------------------------------------

  @tag :integration
  test "SUPERADMIN users get superadmin_limit", %{bucket: bucket} do
    {:ok, user} =
      Accounts.register_user(%{
        email: "rate_admin_#{System.unique_integer()}@example.com",
        username: "rate_admin#{System.unique_integer([:positive])}",
        password: "Password1"
      })

    # Promote to SUPERADMIN
    {:ok, superadmin} =
      user
      |> Zeny.Accounts.User.global_role_changeset(%{global_role: "SUPERADMIN"})
      |> Zeny.Repo.update()

    {:ok, token, _} = Tokens.generate_access_token(superadmin)
    conn = build_conn_with_token(token)

    opts = [limit: 2, authenticated_limit: 5, superadmin_limit: 10, window: 60_000, bucket: bucket]

    # Make 10 requests — all should be allowed for SUPERADMIN
    results = for _ <- 1..10, do: call_plug(conn, opts)
    assert Enum.all?(results, fn r -> not r.halted end)

    # 11th request should be denied
    denied = call_plug(conn, opts)
    assert denied.halted
    assert denied.status == 429
    assert get_resp_header(denied, "x-ratelimit-limit") == ["10"]
  end

  # ---------------------------------------------------------------------------
  # 8. Invalid token falls back to IP-based limiting
  # ---------------------------------------------------------------------------

  test "invalid Bearer token falls back to IP-based rate limiting", %{bucket: bucket} do
    conn =
      conn(:get, "/")
      |> Map.put(:remote_ip, {10, 0, 0, 99})
      |> put_req_header("authorization", "Bearer invalid.token.here")

    result = call_plug(conn, limit: 10, window: 60_000, bucket: bucket)

    refute result.halted
    # Should use the unauthenticated limit (10)
    assert get_resp_header(result, "x-ratelimit-limit") == ["10"]
  end
end
