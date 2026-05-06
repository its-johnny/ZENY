defmodule ZenyWeb.Plugs.SentryContext do
  @moduledoc """
  Plug that populates Sentry's per-process request context.

  Extracts the HTTP method, request path, and request ID from the `conn` and
  forwards them to `Zeny.ErrorTracker.set_request_context/1`.  This ensures
  that any Sentry event captured during the lifetime of the request includes
  the relevant request metadata.

  The plug is a pure pass-through: it never modifies the `conn`.

  ## Usage

  Add to the `:graphql` and `:api` pipelines in `ZenyWeb.Router`:

      pipeline :graphql do
        ...
        plug ZenyWeb.Plugs.SentryContext
      end

  Requirements: 20.1, 20.2
  """

  @behaviour Plug

  import Plug.Conn

  @impl Plug
  def init(opts), do: opts

  @impl Plug
  def call(conn, _opts) do
    request_id = conn.assigns[:request_id] || get_resp_header(conn, "x-request-id") |> List.first()

    Zeny.ErrorTracker.set_request_context(%{
      method: conn.method,
      url: conn.request_path,
      request_id: request_id
    })

    conn
  end
end
