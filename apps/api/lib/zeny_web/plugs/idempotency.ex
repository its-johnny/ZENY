defmodule ZenyWeb.Plugs.Idempotency do
  @moduledoc """
  Plug that enforces idempotency for critical operations.

  Checks for an `Idempotency-Key` header in incoming requests. If present:
  1. Checks if the key has been seen before (within 24 hours)
  2. If duplicate, returns the cached response immediately
  3. If new, allows the request to proceed and caches the response

  This plug should be applied to routes that perform critical mutations
  (payments, ticket purchases, account creation).

  Requirements: 67.1, 67.2, 67.3
  """

  import Plug.Conn

  require Logger

  alias Zeny.Idempotency

  @behaviour Plug

  @idempotency_header "idempotency-key"

  @impl true
  def init(opts), do: opts

  @impl true
  def call(conn, _opts) do
    case get_idempotency_key(conn) do
      nil ->
        # No idempotency key — proceed normally
        conn

      key ->
        handle_idempotent_request(conn, key)
    end
  end

  # ---------------------------------------------------------------------------
  # Private
  # ---------------------------------------------------------------------------

  defp get_idempotency_key(conn) do
    case get_req_header(conn, @idempotency_header) do
      [key | _] when byte_size(key) > 0 -> key
      _ -> nil
    end
  end

  defp handle_idempotent_request(conn, key) do
    case Idempotency.check(key) do
      {:ok, :new} ->
        # Reserve the key and let the request proceed
        case Idempotency.reserve(key) do
          :ok ->
            # Register a before_send callback to cache the response
            attach_before_send(conn, key)

          {:error, :already_exists} ->
            # Another request with this key is in-flight
            conn
            |> put_resp_content_type("application/json")
            |> send_resp(409, Jason.encode!(%{
              errors: [%{
                message: Gettext.dgettext(ZenyWeb.Gettext, "notifications", "idempotency_conflict"),
                extensions: %{code: "CONFLICT"}
              }]
            }))
            |> halt()
        end

      {:ok, :processing} ->
        conn
        |> put_resp_content_type("application/json")
        |> send_resp(409, Jason.encode!(%{
          errors: [%{
            message: Gettext.dgettext(ZenyWeb.Gettext, "notifications", "idempotency_conflict"),
            extensions: %{code: "CONFLICT"}
          }]
        }))
        |> halt()

      {:ok, cached_response} ->
        # Return the cached response
        status = Map.get(cached_response, "status_code", 200)
        body = Map.get(cached_response, "body", "{}")

        conn
        |> put_resp_content_type("application/json")
        |> put_resp_header("x-idempotent-replayed", "true")
        |> send_resp(status, body)
        |> halt()
    end
  end

  defp attach_before_send(conn, key) do
    Plug.Conn.register_before_send(conn, fn sent_conn ->
      # Only cache successful responses (2xx)
      if sent_conn.status in 200..299 do
        response = %{
          "status_code" => sent_conn.status,
          "body" => sent_conn.resp_body |> to_string()
        }

        Idempotency.store_response(key, response)
      else
        # Release the key on failure so it can be retried
        Idempotency.release(key)
      end

      sent_conn
    end)
  end
end
