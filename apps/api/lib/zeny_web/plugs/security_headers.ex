defmodule ZenyWeb.Plugs.SecurityHeaders do
  @moduledoc """
  Plug to add security headers to all responses.
  Implements requirements for XSS protection, CSRF protection, and HTTPS enforcement.

  ## CSRF Protection Strategy (Requirements 24.1, 24.7)

  ZENY does **not** use traditional double-submit CSRF tokens because:

  1. **GraphQL API** — All state-changing operations are GraphQL mutations that
     require a valid `Authorization: Bearer <access_token>` header. Browsers
     never automatically attach custom `Authorization` headers to cross-origin
     requests, so these endpoints are inherently not vulnerable to CSRF.

  2. **Session cookie** — The Phoenix session cookie (used only for the
     LiveDashboard in development) is configured with `SameSite=Strict` in
     `endpoint.ex`, preventing the browser from sending it on any cross-site
     request.

  3. **Refresh-token cookie** — The Next.js web platform stores the refresh
     token in an `HttpOnly; SameSite=Strict` cookie. `SameSite=Strict` blocks
     the browser from sending the cookie on cross-site requests, making CSRF
     attacks against the token-refresh endpoint impossible.

  4. **Mobile apps** — Expo/React Native apps authenticate exclusively with
     Bearer tokens in the `Authorization` header. Mobile HTTP clients do not
     have the browser's automatic cookie-sending behaviour, so they are not
     vulnerable to CSRF (Requirement 24.7).

  5. **CORS** — The API only allows requests from trusted origins (configured
     via `ALLOWED_ORIGINS`), providing an additional layer of defence.
  """
  import Plug.Conn

  def init(opts), do: opts

  def call(conn, _opts) do
    conn
    |> put_resp_header("content-security-policy", csp_header())
    |> put_resp_header("x-content-type-options", "nosniff")
    |> put_resp_header("x-frame-options", "DENY")
    |> put_resp_header("x-xss-protection", "1; mode=block")
    |> put_resp_header("referrer-policy", "strict-origin-when-cross-origin")
    |> put_resp_header("permissions-policy", "geolocation=(), microphone=(), camera=()")
    |> maybe_add_hsts_header()
  end

  defp csp_header do
    """
    default-src 'self';
    script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net;
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    font-src 'self' https://fonts.gstatic.com;
    img-src 'self' data: https:;
    connect-src 'self' wss: https:;
    frame-ancestors 'none';
    base-uri 'self';
    form-action 'self';
    """
    |> String.replace(~r/\r?\n/, " ")
    |> String.trim()
  end

  defp maybe_add_hsts_header(conn) do
    if Mix.env() == :prod do
      put_resp_header(conn, "strict-transport-security", "max-age=31536000; includeSubDomains")
    else
      conn
    end
  end
end
