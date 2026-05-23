defmodule ZenyWeb.ScannerController do
  @moduledoc """
  REST controller for scanner operations.

  All endpoints use `X-Scanner-Token` header for authentication — no JWT required.
  See SCANNER_BEHAVIOUR.md §11 for endpoint specification.
  """

  use ZenyWeb, :controller

  alias Zeny.Tickets

  require Logger

  @doc """
  POST /api/scanner/activate

  Activates a scanner by verifying the token and returning the encrypted hash cache.
  """
  def activate(conn, %{"token" => raw_token, "deviceId" => device_id}) do
    case Tickets.activate_scanner(raw_token) do
      {:ok, scanner_token} ->
        case Tickets.encrypted_hash_cache(scanner_token, raw_token) do
          {:ok, encrypted_cache} ->
            Logger.info("Scanner activated: #{scanner_token.label} (device: #{device_id})")

            conn
            |> put_status(200)
            |> json(%{
              encryptedCache: encrypted_cache,
              channelToken: generate_channel_token(scanner_token),
              eventMeta: %{
                eventId: scanner_token.event_id,
                eventName: scanner_token.event.title,
                tokenLabel: scanner_token.label,
                entranceZone: scanner_token.entrance_zone
              }
            })

          {:error, reason} ->
            Logger.error("Cache encryption failed: #{inspect(reason)}")
            conn |> put_status(500) |> json(%{error: "Cache generation failed"})
        end

      {:error, :invalid} ->
        conn |> put_status(401) |> json(%{error: "Token not recognised"})

      {:error, :expired} ->
        conn |> put_status(401) |> json(%{error: "This token has expired"})

      {:error, :not_yet_valid} ->
        conn |> put_status(401) |> json(%{error: "This token is not active yet"})

      {:error, :revoked} ->
        conn |> put_status(401) |> json(%{error: "This token has been revoked"})
    end
  end

  def activate(conn, _params) do
    conn |> put_status(400) |> json(%{error: "Missing required fields: token, deviceId"})
  end

  @doc """
  POST /api/scanner/verify

  Verifies a QR code scan online.
  Requires X-Scanner-Token header.
  """
  def verify(conn, %{"qrPayload" => qr_payload_raw}) do
    with {:ok, scanner_token} <- get_scanner_from_header(conn),
         {:ok, qr_payload} <- decode_qr_payload(qr_payload_raw) do
      case Tickets.verify_scan(qr_payload, scanner_token) do
        {:ok, :valid, ticket} ->
          conn
          |> put_status(200)
          |> json(%{
            result: "valid",
            ticket: %{
              id: ticket.id,
              status: ticket.status,
              validatedAt: ticket.validated_at
            }
          })

        {:ok, :already_used} ->
          conn |> put_status(200) |> json(%{result: "already_used"})

        {:ok, :invalid} ->
          conn |> put_status(200) |> json(%{result: "invalid"})
      end
    else
      {:error, :no_token} ->
        conn |> put_status(401) |> json(%{error: "X-Scanner-Token header required"})

      {:error, :invalid} ->
        conn |> put_status(401) |> json(%{error: "Invalid scanner token"})

      {:error, :expired} ->
        conn |> put_status(401) |> json(%{error: "Scanner token expired"})

      {:error, :not_yet_valid} ->
        conn |> put_status(401) |> json(%{error: "Scanner token not active yet"})

      {:error, :revoked} ->
        conn |> put_status(401) |> json(%{error: "Scanner token revoked"})

      {:error, :invalid_payload} ->
        conn |> put_status(400) |> json(%{error: "Invalid QR payload"})
    end
  end

  def verify(conn, _params) do
    conn |> put_status(400) |> json(%{error: "Missing required field: qrPayload"})
  end

  @doc """
  POST /api/scanner/sync

  Syncs offline scans from a scanner device.
  Requires X-Scanner-Token header.
  """
  def sync(conn, %{"scans" => scans}) when is_list(scans) do
    case get_scanner_from_header(conn) do
      {:ok, _scanner_token} ->
        case Tickets.sync_scans(scans) do
          {:ok, results} ->
            conflicts = Enum.filter(results, &(&1.result == "conflict"))

            conn
            |> put_status(200)
            |> json(%{
              results: results,
              conflicts: conflicts
            })
        end

      {:error, :no_token} ->
        conn |> put_status(401) |> json(%{error: "X-Scanner-Token header required"})

      {:error, reason} ->
        conn |> put_status(401) |> json(%{error: "Scanner token #{reason}"})
    end
  end

  def sync(conn, _params) do
    conn |> put_status(400) |> json(%{error: "Missing required field: scans (array)"})
  end

  @doc """
  GET /api/scanner/cache/refresh

  Returns delta cache entries (encrypted) since last sync.
  Requires X-Scanner-Token header.
  """
  def cache_refresh(conn, _params) do
    with [raw_token | _] <- Plug.Conn.get_req_header(conn, "x-scanner-token"),
         {:ok, scanner_token} <- Tickets.activate_scanner(raw_token),
         {:ok, encrypted_cache} <- Tickets.encrypted_hash_cache(scanner_token, raw_token) do
      conn
      |> put_status(200)
      |> json(%{encryptedCache: encrypted_cache})
    else
      [] ->
        conn |> put_status(401) |> json(%{error: "X-Scanner-Token header required"})

      {:error, :invalid} ->
        conn |> put_status(401) |> json(%{error: "Invalid scanner token"})

      {:error, :expired} ->
        conn |> put_status(401) |> json(%{error: "Scanner token expired"})

      {:error, :not_yet_valid} ->
        conn |> put_status(401) |> json(%{error: "Scanner token not active yet"})

      {:error, :revoked} ->
        conn |> put_status(401) |> json(%{error: "Scanner token revoked"})

      {:error, _other} ->
        conn |> put_status(500) |> json(%{error: "Cache refresh failed"})
    end
  end

  # ===========================================================================
  # Private
  # ===========================================================================

  defp get_scanner_from_header(conn) do
    case Plug.Conn.get_req_header(conn, "x-scanner-token") do
      [raw_token | _] -> Tickets.activate_scanner(raw_token)
      [] -> {:error, :no_token}
    end
  end

  defp decode_qr_payload(raw) when is_binary(raw) do
    case Jason.decode(raw) do
      {:ok, %{"ticketId" => ticket_id, "eventId" => event_id} = payload} ->
        validate_qr_payload_ids(payload, ticket_id, event_id)

      {:ok, _} ->
        {:error, :invalid_payload}

      {:error, _} ->
        {:error, :invalid_payload}
    end
  end

  defp decode_qr_payload(%{"ticketId" => ticket_id, "eventId" => event_id} = payload) do
    validate_qr_payload_ids(payload, ticket_id, event_id)
  end

  defp decode_qr_payload(_), do: {:error, :invalid_payload}

  defp validate_qr_payload_ids(payload, ticket_id, event_id)
       when is_binary(ticket_id) and is_binary(event_id) do
    with {:ok, _ticket_uuid} <- Ecto.UUID.cast(ticket_id),
         {:ok, _event_uuid} <- Ecto.UUID.cast(event_id) do
      {:ok, payload}
    else
      :error -> {:error, :invalid_payload}
    end
  end

  defp validate_qr_payload_ids(_payload, _ticket_id, _event_id), do: {:error, :invalid_payload}

  defp generate_channel_token(scanner_token) do
    # Generate a Phoenix.Token for channel authentication
    Phoenix.Token.sign(
      ZenyWeb.Endpoint,
      "scanner_channel",
      %{
        scanner_token_id: scanner_token.id,
        event_id: scanner_token.event_id
      }
    )
  end
end
