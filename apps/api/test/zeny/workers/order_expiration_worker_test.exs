defmodule Zeny.Workers.OrderExpirationWorkerTest do
  use Zeny.DataCase, async: true

  @moduledoc "Unit tests for OrderExpirationWorker."

  alias Zeny.Repo
  alias Zeny.Tickets
  alias Zeny.Tickets.{Order, TicketType}
  alias Zeny.Workers.OrderExpirationWorker

  import Zeny.TicketsFixtures

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp setup_order_scenario(opts) do
    expires_offset = Keyword.get(opts, :expires_offset, -900)

    user = create_user()
    company = create_company_for(user)
    event = create_published_event(user, company)
    ticket_type = create_ticket_type(user, event.id, %{quantity: 10})

    # Purchase tickets (creates a pending order with 15-min expiry)
    {:ok, order} = Tickets.purchase_tickets(user, event.id, [{ticket_type.id, 2}])

    # Manually adjust expires_at to simulate time passing
    adjusted_expires_at =
      DateTime.utc_now()
      |> DateTime.add(expires_offset, :second)
      |> DateTime.truncate(:second)

    {1, _} =
      from(o in Order, where: o.id == ^order.id)
      |> Repo.update_all(set: [expires_at: adjusted_expires_at])

    order = Repo.get!(Order, order.id)
    {user, event, ticket_type, order}
  end

  # ---------------------------------------------------------------------------
  # Tests
  # ---------------------------------------------------------------------------

  describe "perform/1" do
    test "expires pending orders past their expires_at" do
      {_user, _event, _ticket_type, order} = setup_order_scenario(expires_offset: -900)

      assert order.status == "pending"

      assert :ok = OrderExpirationWorker.perform(%Oban.Job{args: %{}})

      updated_order = Repo.get!(Order, order.id)
      assert updated_order.status == "expired"
    end

    test "releases reserved stock when expiring an order" do
      {_user, _event, ticket_type, order} = setup_order_scenario(expires_offset: -900)

      # sold_count should be 2 after purchase
      tt_before = Repo.get!(TicketType, ticket_type.id)
      assert tt_before.sold_count == 2

      assert :ok = OrderExpirationWorker.perform(%Oban.Job{args: %{}})

      # After expiration, sold_count should be decremented back
      tt_after = Repo.get!(TicketType, ticket_type.id)
      assert tt_after.sold_count == 0

      # Order should be expired
      updated_order = Repo.get!(Order, order.id)
      assert updated_order.status == "expired"
    end

    test "does not expire orders that have not yet reached expires_at" do
      {_user, _event, _ticket_type, order} = setup_order_scenario(expires_offset: 900)

      assert :ok = OrderExpirationWorker.perform(%Oban.Job{args: %{}})

      updated_order = Repo.get!(Order, order.id)
      assert updated_order.status == "pending"
    end

    test "does not affect already paid orders" do
      {_user, _event, ticket_type, order} = setup_order_scenario(expires_offset: -900)

      # Simulate payment confirmation
      {:ok, _} = Tickets.confirm_payment(order.id, %{payment_id: "pi_test", payment_provider: "stripe"})

      assert :ok = OrderExpirationWorker.perform(%Oban.Job{args: %{}})

      updated_order = Repo.get!(Order, order.id)
      assert updated_order.status == "paid"

      # Stock should remain reserved
      tt = Repo.get!(TicketType, ticket_type.id)
      assert tt.sold_count == 2
    end

    test "handles no expired orders gracefully" do
      assert :ok = OrderExpirationWorker.perform(%Oban.Job{args: %{}})
    end

    test "expires multiple orders in a single run" do
      {_user1, _event1, tt1, order1} = setup_order_scenario(expires_offset: -900)
      {_user2, _event2, tt2, order2} = setup_order_scenario(expires_offset: -1800)

      assert :ok = OrderExpirationWorker.perform(%Oban.Job{args: %{}})

      assert Repo.get!(Order, order1.id).status == "expired"
      assert Repo.get!(Order, order2.id).status == "expired"
      assert Repo.get!(TicketType, tt1.id).sold_count == 0
      assert Repo.get!(TicketType, tt2.id).sold_count == 0
    end
  end
end
