defmodule Zeny.TicketsTest do
  @moduledoc """
  Unit tests for the Tickets context — ticket types, orders, purchase flow,
  payment confirmation/failure, scanner tokens, and scan logging.
  """

  use Zeny.DataCase, async: false

  import Zeny.TicketsFixtures

  alias Zeny.Tickets
  alias Zeny.Tickets.{Order, ScannerToken, Ticket, TicketType}

  # ---------------------------------------------------------------------------
  # Ticket types
  # ---------------------------------------------------------------------------

  describe "create_ticket_type/3" do
    test "creates a ticket type for an event the user manages" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)

      assert {:ok, %TicketType{} = tt} =
               Tickets.create_ticket_type(user, event.id, %{
                 name: "VIP",
                 price: 5000,
                 quantity: 50
               })

      assert tt.name == "VIP"
      assert tt.price == 5000
      assert tt.quantity == 50
      assert tt.sold_count == 0
      assert tt.event_id == event.id
    end

    test "rejects negative prices" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)

      assert {:error, %Ecto.Changeset{}} =
               Tickets.create_ticket_type(user, event.id, %{
                 name: "Bad",
                 price: -1,
                 quantity: 10
               })
    end

    test "rejects non-positive quantity" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)

      assert {:error, %Ecto.Changeset{}} =
               Tickets.create_ticket_type(user, event.id, %{
                 name: "Empty",
                 price: 100,
                 quantity: 0
               })
    end

    test "returns :unauthorized when user has no manager role" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)

      stranger = create_user()

      assert {:error, :unauthorized} =
               Tickets.create_ticket_type(stranger, event.id, %{
                 name: "Sneaky",
                 price: 100,
                 quantity: 10
               })
    end

    test "returns :not_found for unknown event" do
      user = create_user()

      assert {:error, :not_found} =
               Tickets.create_ticket_type(user, Ecto.UUID.generate(), %{
                 name: "Ghost",
                 price: 100,
                 quantity: 10
               })
    end
  end

  describe "delete_ticket_type/2" do
    test "deletes when no tickets are sold" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id)

      assert {:ok, _} = Tickets.delete_ticket_type(user, tt.id)
      assert Tickets.get_ticket_type(tt.id) == nil
    end

    test "refuses to delete when tickets have been sold" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id)

      buyer = create_user()
      assert {:ok, _order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])

      assert {:error, :has_tickets} = Tickets.delete_ticket_type(user, tt.id)
    end
  end

  # ---------------------------------------------------------------------------
  # Purchase flow
  # ---------------------------------------------------------------------------

  describe "purchase_tickets/3" do
    test "creates an order and tickets, decrementing stock atomically" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{quantity: 10, price: 1500})

      buyer = create_user()

      assert {:ok, %Order{} = order} =
               Tickets.purchase_tickets(buyer, event.id, [{tt.id, 3}])

      assert order.user_id == buyer.id
      assert order.event_id == event.id
      assert order.total_amount == 4500
      assert order.currency == "EUR"
      assert length(order.tickets) == 3
      assert Enum.all?(order.tickets, &(&1.status == "pending"))
      assert Enum.all?(order.tickets, & &1.qr_code_hash)
      assert Enum.all?(order.tickets, & &1.totp_secret_encrypted)

      reloaded = Tickets.get_ticket_type(tt.id)
      assert reloaded.sold_count == 3
    end

    test "paid orders include a Stripe client_secret and persisted payment_id" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{quantity: 5, price: 2500})

      buyer = create_user()
      assert {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])

      assert is_binary(order.client_secret)
      assert String.starts_with?(order.client_secret, "pi_test_") or String.starts_with?(order.client_secret, "pi_mock_")

      reloaded = Tickets.get_order(order.id)
      assert reloaded.payment_provider == "stripe"
      assert is_binary(reloaded.payment_id)
      assert reloaded.status == "pending"
    end

    test "free orders are auto-paid and tickets activated" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{price: 0, quantity: 5})

      buyer = create_user()
      assert {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])

      assert order.status == "paid"
      assert Enum.all?(order.tickets, &(&1.status == "active"))
      assert order.payment_provider == "free"
    end

    test "returns :event_not_found for unknown event" do
      buyer = create_user()

      assert {:error, :event_not_found} =
               Tickets.purchase_tickets(buyer, Ecto.UUID.generate(), [
                 {Ecto.UUID.generate(), 1}
               ])
    end

    test "returns :event_not_published for draft events" do
      user = create_user()
      company = create_company_for(user)

      {:ok, draft_event} =
        Zeny.Events.create_event(user, company.id, %{
          title: "Draft",
          start_date: DateTime.utc_now() |> DateTime.add(3600, :second),
          end_date: DateTime.utc_now() |> DateTime.add(7200, :second)
        })

      tt = create_ticket_type(user, draft_event.id)
      buyer = create_user()

      assert {:error, :event_not_published} =
               Tickets.purchase_tickets(buyer, draft_event.id, [{tt.id, 1}])
    end

    test "returns {:not_enough_tickets, name} when stock is insufficient" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{quantity: 2, name: "Limited"})

      buyer = create_user()

      assert {:error, {:not_enough_tickets, "Limited"}} =
               Tickets.purchase_tickets(buyer, event.id, [{tt.id, 5}])

      assert Tickets.get_ticket_type(tt.id).sold_count == 0
    end

    test "returns {:ticket_type_not_found, id} for unknown ticket type" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      missing_id = Ecto.UUID.generate()
      buyer = create_user()

      assert {:error, {:ticket_type_not_found, ^missing_id}} =
               Tickets.purchase_tickets(buyer, event.id, [{missing_id, 1}])
    end

    test "returns {:ticket_type_event_mismatch, id} for cross-event ticket types" do
      user = create_user()
      company = create_company_for(user)
      event_a = create_published_event(user, company, %{title: "Event A"})
      event_b = create_published_event(user, company, %{title: "Event B"})
      tt_a = create_ticket_type(user, event_a.id)
      buyer = create_user()

      assert {:error, {:ticket_type_event_mismatch, _}} =
               Tickets.purchase_tickets(buyer, event_b.id, [{tt_a.id, 1}])
    end

    test "returns {:invalid_quantity, _} for non-positive quantities" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id)
      buyer = create_user()

      assert {:error, {:invalid_quantity, _}} =
               Tickets.purchase_tickets(buyer, event.id, [{tt.id, 0}])
    end

    test "all-or-nothing: rolls back stock if any line fails" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      good_tt = create_ticket_type(user, event.id, %{name: "Good", quantity: 10})
      tight_tt = create_ticket_type(user, event.id, %{name: "Tight", quantity: 1})

      buyer = create_user()

      assert {:error, {:not_enough_tickets, "Tight"}} =
               Tickets.purchase_tickets(buyer, event.id, [{good_tt.id, 2}, {tight_tt.id, 5}])

      assert Tickets.get_ticket_type(good_tt.id).sold_count == 0
      assert Tickets.get_ticket_type(tight_tt.id).sold_count == 0
    end
  end

  describe "confirm_payment/2" do
    test "marks order paid, activates tickets, and enqueues confirmation email" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{price: 2000})
      buyer = create_user()
      {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])

      assert {:ok, paid} =
               Tickets.confirm_payment(order.id, %{
                 payment_id: "pi_123",
                 payment_provider: "stripe"
               })

      assert paid.status == "paid"
      assert paid.payment_id == "pi_123"

      ticket = Repo.get_by(Ticket, order_id: order.id)
      assert ticket.status == "active"

      assert_enqueued(worker: Zeny.Workers.TicketConfirmationWorker)
    end

    test "is idempotent for already-paid orders" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{price: 100})
      buyer = create_user()
      {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])

      assert {:ok, _} =
               Tickets.confirm_payment(order.id, %{payment_id: "x", payment_provider: "stripe"})

      assert {:error, :already_paid} =
               Tickets.confirm_payment(order.id, %{payment_id: "x", payment_provider: "stripe"})
    end

    test "returns :not_found for unknown order" do
      assert {:error, :not_found} =
               Tickets.confirm_payment(Ecto.UUID.generate(), %{
                 payment_id: "pi_x",
                 payment_provider: "stripe"
               })
    end
  end

  describe "fail_order/2" do
    test "marks order failed and releases reserved stock" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{quantity: 10})
      buyer = create_user()
      {:ok, _order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 3}])
      assert Tickets.get_ticket_type(tt.id).sold_count == 3

      [order] = Repo.all(Order)

      assert {:ok, _} =
               Tickets.fail_order(order.id, %{
                 payment_id: "pi_failed",
                 payment_provider: "stripe"
               })

      assert Tickets.get_ticket_type(tt.id).sold_count == 0
      assert Tickets.get_order(order.id).status == "failed"
    end
  end

  # ---------------------------------------------------------------------------
  # Ticket lifecycle
  # ---------------------------------------------------------------------------

  describe "validate_ticket/2" do
    test "marks an active ticket as used" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{price: 0})
      buyer = create_user()
      {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])
      [ticket] = order.tickets

      assert {:ok, used} = Tickets.validate_ticket(ticket.id, "DOOR1")
      assert used.status == "used"
      assert used.validated_by == "DOOR1"
      refute is_nil(used.validated_at)
    end

    test "returns :already_used the second time" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{price: 0})
      buyer = create_user()
      {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])
      [ticket] = order.tickets

      assert {:ok, _} = Tickets.validate_ticket(ticket.id, "DOOR1")
      assert {:error, :already_used} = Tickets.validate_ticket(ticket.id, "DOOR1")
    end
  end

  describe "current_qr_payload/1" do
    test "returns scanner-compatible JSON without exposing the raw TOTP secret" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{price: 0})
      buyer = create_user()
      {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])
      [ticket] = order.tickets
      {token, _raw} = create_scanner_token(user, event.id)

      assert {:ok, current_qr} = Tickets.current_qr_payload(ticket)
      assert current_qr.ticket_id == ticket.id
      assert current_qr.event_id == event.id
      assert is_binary(current_qr.payload)
      assert is_binary(current_qr.totp)
      refute String.contains?(current_qr.payload, ticket.totp_secret_encrypted)

      assert {:ok, decoded_payload} = Jason.decode(current_qr.payload)
      assert decoded_payload["ticketId"] == ticket.id
      assert decoded_payload["eventId"] == event.id
      assert decoded_payload["totp"] == current_qr.totp

      assert {:ok, :valid, _used} = Tickets.verify_scan(decoded_payload, token)
    end

    test "does not generate a current QR payload for inactive tickets" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id)
      buyer = create_user()
      {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])
      [ticket] = order.tickets

      assert ticket.status == "pending"
      assert {:error, :invalid_status} = Tickets.current_qr_payload(ticket)
    end
  end

  describe "cancel_ticket/2" do
    test "owner can cancel their own active ticket" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{price: 0})
      buyer = create_user()
      {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])
      [ticket] = order.tickets

      assert {:ok, cancelled} = Tickets.cancel_ticket(buyer, ticket.id)
      assert cancelled.status == "cancelled"
    end

    test "non-owner cannot cancel" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{price: 0})
      buyer = create_user()
      {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])
      [ticket] = order.tickets

      stranger = create_user()
      assert {:error, :unauthorized} = Tickets.cancel_ticket(stranger, ticket.id)
    end

    test "cannot cancel a used ticket" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{price: 0})
      buyer = create_user()
      {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])
      [ticket] = order.tickets

      {:ok, _} = Tickets.validate_ticket(ticket.id, "DOOR1")
      assert {:error, :already_used} = Tickets.cancel_ticket(buyer, ticket.id)
    end
  end

  # ---------------------------------------------------------------------------
  # Scanner tokens
  # ---------------------------------------------------------------------------

  describe "scanner tokens" do
    test "create_scanner_token/3 returns a hashed token plus the raw value" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)

      future_until =
        DateTime.utc_now() |> DateTime.add(3600, :second) |> DateTime.truncate(:second)

      future_from =
        DateTime.utc_now() |> DateTime.add(-60, :second) |> DateTime.truncate(:second)

      assert {:ok, %ScannerToken{} = token, raw} =
               Tickets.create_scanner_token(user, event.id, %{
                 label: "Main Door",
                 valid_from: future_from,
                 valid_until: future_until
               })

      assert is_binary(raw)
      assert byte_size(raw) > 0
      refute token.token_hash == raw
    end

    test "activate_scanner/1 verifies a valid token" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      {_token, raw} = create_scanner_token(user, event.id)

      assert {:ok, activated} = Tickets.activate_scanner(raw)
      assert activated.event_id == event.id
    end

    test "activate_scanner/1 rejects an unknown token" do
      assert {:error, :invalid} = Tickets.activate_scanner("BOGUS")
    end

    test "activate_scanner/1 rejects an expired token" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      past = DateTime.utc_now() |> DateTime.add(-7200, :second) |> DateTime.truncate(:second)

      almost_past =
        DateTime.utc_now() |> DateTime.add(-3600, :second) |> DateTime.truncate(:second)

      {_t, raw} =
        create_scanner_token(user, event.id, %{valid_from: past, valid_until: almost_past})

      assert {:error, :expired} = Tickets.activate_scanner(raw)
    end

    test "activate_scanner/1 rejects a token before valid_from" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)

      future_from =
        DateTime.utc_now() |> DateTime.add(3600, :second) |> DateTime.truncate(:second)

      future_until =
        DateTime.utc_now() |> DateTime.add(7200, :second) |> DateTime.truncate(:second)

      {_t, raw} =
        create_scanner_token(user, event.id, %{valid_from: future_from, valid_until: future_until})

      assert {:error, :not_yet_valid} = Tickets.activate_scanner(raw)
    end

    test "revoke_scanner_token/2 prevents future activations" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      {token, raw} = create_scanner_token(user, event.id)

      assert {:ok, _} = Tickets.revoke_scanner_token(user, token.id)
      assert {:error, :revoked} = Tickets.activate_scanner(raw)
    end
  end

  describe "verify_scan/2" do
    setup do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{price: 0})
      buyer = create_user()
      {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])
      [ticket] = order.tickets
      {token, _raw} = create_scanner_token(user, event.id)
      %{ticket: ticket, token: token, event: event}
    end

    test "valid scan transitions ticket to used", %{ticket: ticket, token: token, event: event} do
      payload = qr_payload(ticket, event)
      assert {:ok, :valid, used} = Tickets.verify_scan(payload, token)
      assert used.status == "used"
    end

    test "second scan returns :already_used", %{ticket: ticket, token: token, event: event} do
      payload = qr_payload(ticket, event)
      assert {:ok, :valid, _} = Tickets.verify_scan(payload, token)
      assert {:ok, :already_used} = Tickets.verify_scan(payload, token)
    end

    test "concurrent duplicate scans accept only the first one", %{
      ticket: ticket,
      token: token,
      event: event
    } do
      payload = qr_payload(ticket, event)

      results =
        1..2
        |> Task.async_stream(fn _ -> Tickets.verify_scan(payload, token) end, max_concurrency: 2)
        |> Enum.map(fn {:ok, result} -> result end)

      assert 1 == Enum.count(results, &match?({:ok, :valid, _}, &1))
      assert 1 == Enum.count(results, &match?({:ok, :already_used}, &1))
      assert Tickets.get_ticket(ticket.id).status == "used"
    end

    test "wrong TOTP returns invalid without consuming the ticket", %{
      ticket: ticket,
      token: token,
      event: event
    } do
      payload = %{"ticketId" => ticket.id, "eventId" => event.id, "totp" => "000000"}

      assert {:ok, :invalid} = Tickets.verify_scan(payload, token)
      assert Tickets.get_ticket(ticket.id).status == "active"
    end

    test "stale TOTP returns invalid without consuming the ticket", %{
      ticket: ticket,
      token: token,
      event: event
    } do
      payload = qr_payload(ticket, event, time_offset_seconds: -90)

      assert {:ok, :invalid} = Tickets.verify_scan(payload, token)
      assert Tickets.get_ticket(ticket.id).status == "active"
    end

    test "missing TOTP returns invalid without consuming the ticket", %{
      ticket: ticket,
      token: token,
      event: event
    } do
      payload = %{"ticketId" => ticket.id, "eventId" => event.id}

      assert {:ok, :invalid} = Tickets.verify_scan(payload, token)
      assert Tickets.get_ticket(ticket.id).status == "active"
    end

    test "malformed UUIDs return invalid instead of crashing", %{token: token, event: event} do
      payload = %{"ticketId" => "not-a-uuid", "eventId" => event.id, "totp" => "000000"}

      assert {:ok, :invalid} = Tickets.verify_scan(payload, token)
    end

    test "real ticket from a different event is invalid", %{token: token} do
      user = create_user()
      company = create_company_for(user)
      other_event = create_published_event(user, company, %{title: "Other Event"})
      other_tt = create_ticket_type(user, other_event.id, %{price: 0})
      buyer = create_user()
      {:ok, other_order} = Tickets.purchase_tickets(buyer, other_event.id, [{other_tt.id, 1}])
      [other_ticket] = other_order.tickets
      payload = qr_payload(other_ticket, other_event)

      assert {:ok, :invalid} = Tickets.verify_scan(payload, token)
      assert Tickets.get_ticket(other_ticket.id).status == "active"
    end

    test "random nonexistent ticket is invalid", %{token: token} do
      payload = %{
        "ticketId" => Ecto.UUID.generate(),
        "eventId" => Ecto.UUID.generate(),
        "totp" => "x"
      }

      assert {:ok, :invalid} = Tickets.verify_scan(payload, token)
    end
  end

  # ---------------------------------------------------------------------------
  # Hash cache
  # ---------------------------------------------------------------------------

  describe "encrypted_hash_cache/2" do
    test "returns a Base64 envelope decryptable by CacheCrypto" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      tt = create_ticket_type(user, event.id, %{price: 0})
      buyer = create_user()
      {:ok, _order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 1}])
      {token, raw} = create_scanner_token(user, event.id)

      assert {:ok, envelope} = Tickets.encrypted_hash_cache(token, raw)
      assert is_binary(envelope)

      key =
        Zeny.Tickets.CacheCrypto.derive_cache_key(
          raw,
          Zeny.Tickets.CacheCrypto.master_key()
        )

      assert {:ok, plaintext} = Zeny.Tickets.CacheCrypto.decrypt(envelope, key)
      assert {:ok, decoded} = Jason.decode(plaintext)
      assert decoded["eventId"] == event.id
      assert is_list(decoded["entries"])
      assert length(decoded["entries"]) == 1
      assert is_binary(decoded["pepper"])
      assert [%{"totpSecret" => totp_secret}] = decoded["entries"]
      assert is_binary(totp_secret)
      assert totp_secret != ""
    end

    test "wrong key fails authentication" do
      user = create_user()
      company = create_company_for(user)
      event = create_published_event(user, company)
      {token, raw} = create_scanner_token(user, event.id)

      assert {:ok, envelope} = Tickets.encrypted_hash_cache(token, raw)
      wrong_key = :crypto.strong_rand_bytes(32)

      assert {:error, :decrypt_failed} =
               Zeny.Tickets.CacheCrypto.decrypt(envelope, wrong_key)
    end
  end

  defp qr_payload(ticket, event, opts \\ []) do
    time = System.os_time(:second) + Keyword.get(opts, :time_offset_seconds, 0)
    secret = Base.decode32!(ticket.totp_secret_encrypted, padding: false)
    totp = NimbleTOTP.verification_code(secret, time: time)

    %{"ticketId" => ticket.id, "eventId" => event.id, "totp" => totp}
  end
end
