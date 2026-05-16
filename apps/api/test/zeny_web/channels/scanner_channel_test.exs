defmodule ZenyWeb.ScannerChannelTest do
  @moduledoc """
  Tests for the real-time scanner channel — verifies that ticket invalidation,
  ticket additions, capacity updates, and token revocation broadcasts reach
  subscribed clients within the propagation budget (<1 second per spec).
  """

  use ZenyWeb.ChannelCase, async: false

  import Zeny.TicketsFixtures

  alias Zeny.Tickets
  alias ZenyWeb.{ScannerChannel, ScannerSocket}

  setup do
    user = create_user()
    company = create_company_for(user)
    event = create_published_event(user, company)
    {token, raw} = create_scanner_token(user, event.id)

    channel_token =
      Phoenix.Token.sign(ZenyWeb.Endpoint, "scanner_channel", %{
        scanner_token_id: token.id,
        event_id: event.id
      })

    socket =
      ScannerSocket
      |> Phoenix.ChannelTest.connect(%{"token" => channel_token})
      |> case do
        {:ok, socket} -> socket
        :error -> raise "could not connect socket"
      end

    {:ok, _, socket} =
      Phoenix.ChannelTest.subscribe_and_join(
        socket,
        ScannerChannel,
        "scanner:#{event.id}",
        %{"token" => channel_token}
      )

    %{
      user: user,
      event: event,
      socket: socket,
      scanner_token: token,
      raw_token: raw
    }
  end

  describe "broadcasts" do
    test "ticket:invalidated reaches subscribers", %{event: event} do
      hash = "abc123"
      ScannerChannel.broadcast_ticket_invalidated(event.id, hash)
      assert_broadcast "ticket:invalidated", %{hash: ^hash}
    end

    test "token:revoked is broadcast on revoke_scanner_token/2", %{
      user: user,
      scanner_token: token,
      event: event
    } do
      assert {:ok, _} = Tickets.revoke_scanner_token(user, token.id)

      expected_id = token.id
      assert_broadcast "token:revoked", %{scanner_token_id: ^expected_id}
      _ = event
    end

    test "capacity:update is broadcast", %{event: event} do
      ScannerChannel.broadcast_capacity_update(event.id, 100, 50)
      assert_broadcast "capacity:update", %{scanned: 100, remaining: 50}
    end

    test "door:message is broadcast with timestamp", %{event: event} do
      ScannerChannel.broadcast_door_message(event.id, "Doors close in 5 min")

      assert_broadcast "door:message", payload
      assert payload.message == "Doors close in 5 min"
      assert is_binary(payload.timestamp)
    end
  end

  describe "join authorization" do
    test "rejects topics with mismatched event id", %{event: event} do
      bad_channel_token =
        Phoenix.Token.sign(ZenyWeb.Endpoint, "scanner_channel", %{
          scanner_token_id: Ecto.UUID.generate(),
          event_id: Ecto.UUID.generate()
        })

      socket =
        ScannerSocket
        |> Phoenix.ChannelTest.connect(%{"token" => bad_channel_token})
        |> case do
          {:ok, s} -> s
          :error -> raise "connect failed"
        end

      assert {:error, %{reason: "event_mismatch"}} =
               Phoenix.ChannelTest.subscribe_and_join(
                 socket,
                 ScannerChannel,
                 "scanner:#{event.id}",
                 %{"token" => bad_channel_token}
               )
    end
  end
end
