defmodule Zeny.Workers.ProcessWebhookWorkerStripeTest do
  @moduledoc """
  Tests that ProcessWebhookWorker correctly translates Stripe payment_intent
  events into Tickets context state changes.
  """

  use Zeny.DataCase, async: false

  import Zeny.TicketsFixtures

  alias Zeny.Tickets
  alias Zeny.Workers.ProcessWebhookWorker

  defp build_event(type, order_id, intent_id \\ "pi_test_123") do
    %{
      "type" => type,
      "data" => %{
        "object" => %{
          "id" => intent_id,
          "metadata" => %{"order_id" => order_id}
        }
      }
    }
    |> Jason.encode!()
  end

  defp run(payload) do
    ProcessWebhookWorker.perform(%Oban.Job{
      args: %{
        "provider" => "stripe",
        "payload" => payload,
        "received_at" => DateTime.utc_now() |> DateTime.to_iso8601()
      },
      attempt: 1
    })
  end

  setup do
    user = create_user()
    company = create_company_for(user)
    event = create_published_event(user, company)
    tt = create_ticket_type(user, event.id, %{price: 1500, quantity: 5})
    buyer = create_user()
    {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{tt.id, 2}])

    %{order: order, ticket_type: tt}
  end

  test "payment_intent.succeeded confirms the order", %{order: order} do
    payload = build_event("payment_intent.succeeded", order.id, "pi_ok")

    assert :ok = run(payload)

    paid = Tickets.get_order(order.id)
    assert paid.status == "paid"
    assert paid.payment_provider == "stripe"
    assert paid.payment_id == "pi_ok"
  end

  test "payment_intent.succeeded is idempotent on replays", %{order: order} do
    payload = build_event("payment_intent.succeeded", order.id, "pi_ok")
    assert :ok = run(payload)
    assert :ok = run(payload)
    assert Tickets.get_order(order.id).status == "paid"
  end

  test "payment_intent.payment_failed releases reserved stock", %{
    order: order,
    ticket_type: tt
  } do
    assert Tickets.get_ticket_type(tt.id).sold_count == 2

    payload = build_event("payment_intent.payment_failed", order.id, "pi_fail")
    assert :ok = run(payload)

    assert Tickets.get_order(order.id).status == "failed"
    assert Tickets.get_ticket_type(tt.id).sold_count == 0
  end

  test "payment_intent.canceled also fails the order", %{order: order} do
    payload = build_event("payment_intent.canceled", order.id, "pi_cancel")
    assert :ok = run(payload)
    assert Tickets.get_order(order.id).status == "failed"
  end

  test "events without order_id metadata are no-ops" do
    payload =
      Jason.encode!(%{
        "type" => "payment_intent.succeeded",
        "data" => %{"object" => %{"id" => "pi_x", "metadata" => %{}}}
      })

    assert :ok = run(payload)
  end

  test "events for unknown orders log and ack" do
    payload = build_event("payment_intent.succeeded", Ecto.UUID.generate(), "pi_unknown")
    assert :ok = run(payload)
  end

  test "unknown event types are ignored", %{order: order} do
    payload = build_event("payment_intent.created", order.id)
    assert :ok = run(payload)
    assert Tickets.get_order(order.id).status == "pending"
  end

  test "garbage payloads are tolerated" do
    assert :ok = run("not-json")
    assert :ok = run("{}")
  end
end
