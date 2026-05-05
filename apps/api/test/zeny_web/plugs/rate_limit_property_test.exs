defmodule ZenyWeb.Plugs.RateLimitPropertyTest do
  @moduledoc """
  Property-based tests for the ZenyWeb.Plugs.RateLimit plug.

  Property 39: Rate limiting enforces limits
  Validates: Requirements 17.1, 17.2, 17.3
  """

  use ExUnit.Case, async: false
  use ExUnitProperties

  import Plug.Conn
  import Plug.Test

  alias ZenyWeb.Plugs.RateLimit

  @moduletag timeout: 120_000

  # Start the ETS rate limiter once for this test module.
  setup_all do
    case Zeny.TestRateLimiter.start_link(clean_period: :timer.minutes(10)) do
      {:ok, _pid} -> :ok
      {:error, {:already_started, _pid}} -> :ok
    end

    :ok
  end

  # ---------------------------------------------------------------------------
  # Generators
  # ---------------------------------------------------------------------------

  defp ip_tuple_gen do
    gen all a <- integer(1..254),
            b <- integer(0..255),
            c <- integer(0..255),
            d <- integer(1..254) do
      {a, b, c, d}
    end
  end

  defp user_id_gen do
    # Generate UUID-like strings
    gen all part1 <- string(:alphanumeric, length: 8),
            part2 <- string(:alphanumeric, length: 4),
            part3 <- string(:alphanumeric, length: 4),
            part4 <- string(:alphanumeric, length: 12) do
      "#{part1}-#{part2}-#{part3}-#{part4}"
    end
  end

  defp small_limit_gen do
    # Use small limits (2..5) so tests run quickly
    integer(2..5)
  end

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp build_ip_conn(ip_tuple) do
    conn(:get, "/")
    |> Map.put(:remote_ip, ip_tuple)
  end

  defp call_plug(conn, opts) do
    RateLimit.call(conn, RateLimit.init(opts))
  end

  defp unique_bucket do
    "prop_#{System.unique_integer([:positive, :monotonic])}"
  end

  # ---------------------------------------------------------------------------
  # Property 39: Rate limiting enforces limits
  # Validates: Requirements 17.1, 17.2, 17.3
  # ---------------------------------------------------------------------------

  @tag :property
  property "for any IP, after N+1 requests with limit N, the last returns 429" do
    check all ip <- ip_tuple_gen(),
              limit <- small_limit_gen(),
              max_runs: 20 do
      bucket = unique_bucket()
      conn = build_ip_conn(ip)
      opts = [limit: limit, window: 60_000, bucket: bucket]

      # Make exactly `limit` requests — all should be allowed
      allowed_results = for _ <- 1..limit, do: call_plug(conn, opts)
      assert Enum.all?(allowed_results, fn r -> not r.halted end),
             "Expected all #{limit} requests within limit to be allowed for IP #{inspect(ip)}"

      # The (limit + 1)th request should be denied
      denied = call_plug(conn, opts)
      assert denied.halted,
             "Expected request #{limit + 1} to be denied for IP #{inspect(ip)}"
      assert denied.status == 429
    end
  end

  @tag :property
  property "for any user_id, after N+1 requests with limit N, the last returns 429" do
    check all user_id <- user_id_gen(),
              limit <- small_limit_gen(),
              max_runs: 20 do
      bucket = unique_bucket()

      # Simulate an authenticated conn by pre-building a conn that the plug
      # would identify as "user:{user_id}". We do this by directly calling
      # the rate limiter with the user key, bypassing token parsing.
      # We test the rate limiter key logic directly.
      rate_limiter = Application.get_env(:zeny, :rate_limiter_module, Zeny.RateLimiter)
      key = "#{bucket}:user:#{user_id}"

      # Hit the rate limiter `limit` times — all should be allowed
      allowed_results =
        for _ <- 1..limit do
          rate_limiter.hit(key, 60_000, limit)
        end

      assert Enum.all?(allowed_results, fn
               {:allow, _} -> true
               _ -> false
             end),
             "Expected all #{limit} hits to be allowed for user #{user_id}"

      # The (limit + 1)th hit should be denied
      assert {:deny, _} = rate_limiter.hit(key, 60_000, limit),
             "Expected hit #{limit + 1} to be denied for user #{user_id}"
    end
  end

  @tag :property
  property "requests within the limit all succeed (200 pass-through)" do
    check all ip <- ip_tuple_gen(),
              limit <- small_limit_gen(),
              n_requests <- integer(1..limit),
              max_runs: 20 do
      bucket = unique_bucket()
      conn = build_ip_conn(ip)
      opts = [limit: limit, window: 60_000, bucket: bucket]

      results = for _ <- 1..n_requests, do: call_plug(conn, opts)

      assert Enum.all?(results, fn r -> not r.halted end),
             "Expected all #{n_requests} requests (limit=#{limit}) to pass for IP #{inspect(ip)}"
    end
  end

  @tag :property
  property "rate limit headers are always present on allowed requests" do
    check all ip <- ip_tuple_gen(),
              limit <- small_limit_gen(),
              max_runs: 20 do
      bucket = unique_bucket()
      conn = build_ip_conn(ip)
      opts = [limit: limit, window: 60_000, bucket: bucket]

      result = call_plug(conn, opts)

      refute result.halted

      [limit_header] = get_resp_header(result, "x-ratelimit-limit")
      [remaining_header] = get_resp_header(result, "x-ratelimit-remaining")
      [reset_header] = get_resp_header(result, "x-ratelimit-reset")

      assert String.to_integer(limit_header) == limit
      assert String.to_integer(remaining_header) >= 0
      assert String.to_integer(remaining_header) < limit
      assert String.to_integer(reset_header) > System.os_time(:second)
    end
  end

  @tag :property
  property "different IPs have independent rate limit counters" do
    check all ip_a <- ip_tuple_gen(),
              ip_b <- ip_tuple_gen(),
              limit <- small_limit_gen(),
              max_runs: 15 do
      # Skip if IPs happen to be the same
      if ip_a != ip_b do
        bucket = unique_bucket()
        conn_a = build_ip_conn(ip_a)
        conn_b = build_ip_conn(ip_b)
        opts = [limit: limit, window: 60_000, bucket: bucket]

        # Exhaust limit for ip_a
        for _ <- 1..limit, do: call_plug(conn_a, opts)
        denied_a = call_plug(conn_a, opts)

        # ip_b should still be allowed
        allowed_b = call_plug(conn_b, opts)

        assert denied_a.halted,
               "Expected ip_a #{inspect(ip_a)} to be denied after #{limit} requests"
        refute allowed_b.halted,
               "Expected ip_b #{inspect(ip_b)} to be allowed (independent counter)"
      end
    end
  end
end
