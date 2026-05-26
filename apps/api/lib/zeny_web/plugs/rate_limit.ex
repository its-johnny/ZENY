defmodule ZenyWeb.Plugs.RateLimit do
  @moduledoc """
  Plug that enforces rate limiting on incoming requests.

  Identifies requesters by:
  - Authenticated users (valid Bearer token): `"user:{user_id}"`
  - SUPERADMIN users: same identifier but with higher limits
  - Unauthenticated requests: `"ip:{remote_ip}"`

  Supports tiered limits via opts:
  - `:limit` — requests allowed per window for unauthenticated (default: 100)
  - `:authenticated_limit` — requests allowed per window for authenticated users (default: 1000)
  - `:superadmin_limit` — requests allowed per window for SUPERADMIN users (default: 5000)
  - `:window` — time window in milliseconds (default: 60_000)
  - `:bucket` — key prefix for the rate limit bucket (default: "general")

  On allow: adds `x-ratelimit-limit`, `x-ratelimit-remaining`, `x-ratelimit-reset` headers.
  On deny: returns 429 with `retry-after` header and halts.

  Requirements: 17.1, 17.2, 17.3, 17.7
  """

  @behaviour Plug

  import Plug.Conn
  require Logger

  alias Zeny.Auth.Tokens

  @impl Plug
  def init(opts) do
    %{
      limit: Keyword.get(opts, :limit, 100),
      authenticated_limit: Keyword.get(opts, :authenticated_limit, 1000),
      superadmin_limit: Keyword.get(opts, :superadmin_limit, 5000),
      window: Keyword.get(opts, :window, 60_000),
      bucket: Keyword.get(opts, :bucket, "general")
    }
  end

  @impl Plug
  def call(conn, opts) do
    {identifier, limit} = get_identifier_and_limit(conn, opts)
    bucket = opts.bucket
    window = opts.window
    key = "#{bucket}:#{identifier}"

    rate_limiter = Application.get_env(:zeny, :rate_limiter_module, Zeny.RateLimiter)

    case safe_hit(rate_limiter, key, window, limit) do
      {:allow, count} ->
        reset_at = System.os_time(:second) + div(window, 1000)

        conn
        |> put_resp_header("x-ratelimit-limit", to_string(limit))
        |> put_resp_header("x-ratelimit-remaining", to_string(max(limit - count, 0)))
        |> put_resp_header("x-ratelimit-reset", to_string(reset_at))

      {:deny, _timeout} ->
        retry_after = div(window, 1000)

        conn
        |> put_resp_header("retry-after", to_string(retry_after))
        |> send_resp(429, "Rate limit exceeded")
        |> halt()

      :error ->
        # Backing store (Redis) is unavailable. Fail open so a missing
        # dependency never takes the whole API down — losing rate limiting
        # temporarily is preferable to returning 500 on every request.
        conn
    end
  end

  # Wraps the rate limiter so a Redis outage (raise or process exit) degrades
  # gracefully to "allow" instead of crashing the request pipeline.
  defp safe_hit(rate_limiter, key, window, limit) do
    rate_limiter.hit(key, window, limit)
  rescue
    error ->
      Logger.warning("Rate limiter unavailable, allowing request: #{inspect(error)}")
      :error
  catch
    kind, reason ->
      Logger.warning(
        "Rate limiter crashed (#{inspect(kind)}), allowing request: #{inspect(reason)}"
      )

      :error
  end

  # Returns {identifier_string, effective_limit} based on auth status.
  defp get_identifier_and_limit(conn, opts) do
    case get_bearer_token(conn) do
      nil ->
        {"ip:#{get_ip(conn)}", opts.limit}

      token ->
        case Tokens.verify_access_token(token) do
          {:ok, %{id: user_id, global_role: "SUPERADMIN"}, _claims} ->
            {"user:#{user_id}", opts.superadmin_limit}

          {:ok, %{id: user_id}, _claims} ->
            {"user:#{user_id}", opts.authenticated_limit}

          {:error, _} ->
            {"ip:#{get_ip(conn)}", opts.limit}
        end
    end
  end

  defp get_bearer_token(conn) do
    case get_req_header(conn, "authorization") do
      ["Bearer " <> token] -> token
      ["bearer " <> token] -> token
      _ -> nil
    end
  end

  defp get_ip(conn) do
    conn.remote_ip
    |> :inet.ntoa()
    |> to_string()
  end
end
