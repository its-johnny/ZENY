defmodule ZenyWeb.ScannerSocket do
  @moduledoc """
  WebSocket endpoint for scanner connections.

  Scanners connect via WebSocket and join event-scoped channels
  for real-time updates (ticket invalidation, capacity, messages).
  """

  use Phoenix.Socket

  channel "scanner:*", ZenyWeb.ScannerChannel

  @impl true
  def connect(%{"token" => token}, socket, _connect_info) do
    case Phoenix.Token.verify(ZenyWeb.Endpoint, "scanner_channel", token, max_age: 86_400) do
      {:ok, %{scanner_token_id: scanner_token_id, event_id: event_id}} ->
        socket =
          socket
          |> assign(:scanner_token_id, scanner_token_id)
          |> assign(:event_id, event_id)

        {:ok, socket}

      {:error, _reason} ->
        :error
    end
  end

  def connect(_params, _socket, _connect_info), do: :error

  @impl true
  def id(socket), do: "scanner:#{socket.assigns.scanner_token_id}"
end
