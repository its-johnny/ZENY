defmodule ZenyWeb.ScannerChannel do
  @moduledoc """
  Phoenix Channel for real-time scanner communication.

  Scanners subscribe to event-scoped topics and receive:
  - ticket:invalidated — patch local cache (flag hash as invalid)
  - ticket:added — append new hash entry to local cache
  - capacity:update — update live counter in scanner header
  - door:message — display manager broadcast on screen
  - token:revoked — exit scanner mode gracefully

  Scanners publish:
  - scan:completed — powers live check-in feed in Manager dashboard
  - scan:conflict — local deduplication detects suspicious re-scan

  See SCANNER_BEHAVIOUR.md §8 for full specification.
  """

  use Phoenix.Channel

  require Logger

  @doc """
  Joins the scanner channel for a specific event.

  Requires a valid channel token (issued during scanner activation).
  Topic format: "scanner:EVENT_ID"
  """
  def join("scanner:" <> event_id, %{"token" => token}, socket) do
    case Phoenix.Token.verify(ZenyWeb.Endpoint, "scanner_channel", token, max_age: 86_400) do
      {:ok, %{event_id: ^event_id, scanner_token_id: scanner_token_id}} ->
        socket =
          socket
          |> assign(:event_id, event_id)
          |> assign(:scanner_token_id, scanner_token_id)

        Logger.info("Scanner joined channel for event #{event_id} (token: #{scanner_token_id})")
        {:ok, socket}

      {:ok, _} ->
        {:error, %{reason: "event_mismatch"}}

      {:error, reason} ->
        {:error, %{reason: to_string(reason)}}
    end
  end

  def join(_, _, _socket) do
    {:error, %{reason: "invalid_topic"}}
  end

  @doc """
  Handles scan:completed events from scanners.
  Broadcasts to all subscribers (Manager dashboard).
  """
  def handle_in("scan:completed", payload, socket) do
    broadcast_from(socket, "scan:completed", payload)
    {:noreply, socket}
  end

  def handle_in("scan:conflict", payload, socket) do
    broadcast_from(socket, "scan:conflict", payload)
    {:noreply, socket}
  end

  def handle_in(_event, _payload, socket) do
    {:noreply, socket}
  end

  # ===========================================================================
  # Server-side broadcast functions (called from context modules)
  # ===========================================================================

  @doc """
  Broadcasts a ticket invalidation to all scanners for an event.

  Called when a ticket is cancelled, refunded, or revoked.
  Target: < 1 second propagation.
  """
  @spec broadcast_ticket_invalidated(String.t(), String.t()) :: :ok
  def broadcast_ticket_invalidated(event_id, ticket_hash) do
    ZenyWeb.Endpoint.broadcast("scanner:#{event_id}", "ticket:invalidated", %{
      hash: ticket_hash
    })
  end

  @doc """
  Broadcasts a new ticket addition to all scanners for an event.

  Called when a new ticket is purchased and activated.
  """
  @spec broadcast_ticket_added(String.t(), map()) :: :ok
  def broadcast_ticket_added(event_id, entry) do
    ZenyWeb.Endpoint.broadcast("scanner:#{event_id}", "ticket:added", entry)
  end

  @doc """
  Broadcasts a capacity update to all scanners for an event.
  """
  @spec broadcast_capacity_update(String.t(), integer(), integer()) :: :ok
  def broadcast_capacity_update(event_id, scanned, remaining) do
    ZenyWeb.Endpoint.broadcast("scanner:#{event_id}", "capacity:update", %{
      scanned: scanned,
      remaining: remaining
    })
  end

  @doc """
  Broadcasts a message from a manager to all scanners for an event.
  """
  @spec broadcast_door_message(String.t(), String.t()) :: :ok
  def broadcast_door_message(event_id, message) do
    ZenyWeb.Endpoint.broadcast("scanner:#{event_id}", "door:message", %{
      message: message,
      timestamp: DateTime.utc_now() |> DateTime.to_iso8601()
    })
  end

  @doc """
  Broadcasts a token revocation to all scanners for an event.

  The scanner matching this token should exit scanner mode gracefully.
  """
  @spec broadcast_token_revoked(String.t(), String.t()) :: :ok
  def broadcast_token_revoked(event_id, scanner_token_id) do
    ZenyWeb.Endpoint.broadcast("scanner:#{event_id}", "token:revoked", %{
      scanner_token_id: scanner_token_id
    })
  end
end
