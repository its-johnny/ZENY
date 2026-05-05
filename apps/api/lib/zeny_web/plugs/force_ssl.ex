defmodule ZenyWeb.Plugs.ForceSSL do
  @moduledoc """
  Plug that redirects HTTP requests to HTTPS in production.

  Implements Requirement 25.1 (accept only HTTPS in production) and
  Requirement 25.2 (redirect HTTP to HTTPS).

  The redirect is a 301 Permanent Redirect so browsers and search engines
  update their bookmarks/indexes to the HTTPS URL.

  The `/health` endpoint is intentionally excluded from the redirect so that
  Kubernetes liveness/readiness probes and load-balancer health checks can
  reach the endpoint over plain HTTP on the internal HTTP listener port.

  The plug is only active when `Application.get_env(:zeny, :force_ssl)` is
  `true` (set in `config/prod.exs`). In development and test environments the
  plug is a no-op, which avoids accidentally locking local browsers to HTTPS.
  """

  import Plug.Conn

  @health_path "/health"

  def init(opts), do: opts

  def call(conn, _opts) do
    if force_ssl?() and http_request?(conn) and not health_check?(conn) do
      redirect_to_https(conn)
    else
      conn
    end
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp force_ssl? do
    Application.get_env(:zeny, :force_ssl, false)
  end

  # A request is considered plain HTTP when the scheme is :http AND the
  # x-forwarded-proto header (set by load balancers / ingress controllers)
  # does not indicate HTTPS.
  defp http_request?(conn) do
    forwarded_proto = get_req_header(conn, "x-forwarded-proto") |> List.first()

    conn.scheme == :http and forwarded_proto != "https"
  end

  defp health_check?(conn) do
    conn.request_path == @health_path
  end

  defp redirect_to_https(conn) do
    host = conn.host
    path = conn.request_path
    query = conn.query_string

    https_url =
      if query != "" do
        "https://#{host}#{path}?#{query}"
      else
        "https://#{host}#{path}"
      end

    conn
    |> put_resp_header("location", https_url)
    |> send_resp(301, "")
    |> halt()
  end
end
