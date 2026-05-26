defmodule ZenyWeb.Resolvers.TicketResolverTest do
  @moduledoc """
  Unit tests for ticket GraphQL resolver authorization.
  """

  use Zeny.DataCase, async: false

  import Zeny.TicketsFixtures

  alias Zeny.Tickets
  alias ZenyWeb.Resolvers.TicketResolver

  describe "get_ticket/3" do
    test "accepts Relay global IDs from myTickets connections" do
      owner = create_user()
      company = create_company_for(owner)
      event = create_published_event(owner, company)
      ticket_type = create_ticket_type(owner, event.id, %{price: 0})
      buyer = create_user()

      {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{ticket_type.id, 1}])
      [ticket] = order.tickets

      global_id =
        Absinthe.Relay.Node.to_global_id(:ticket, ticket.id, ZenyWeb.Schema)

      assert {:ok, loaded} =
               TicketResolver.get_ticket(nil, %{id: global_id}, auth_ctx(buyer))

      assert loaded.id == ticket.id
    end
  end

  describe "current_qr_payload/3" do
    test "does not expose another user's current QR payload" do
      owner = create_user()
      company = create_company_for(owner)
      event = create_published_event(owner, company)
      ticket_type = create_ticket_type(owner, event.id, %{price: 0})
      buyer = create_user()
      stranger = create_user()

      {:ok, order} = Tickets.purchase_tickets(buyer, event.id, [{ticket_type.id, 1}])
      [ticket] = order.tickets

      assert {:error, :unauthorized} =
               TicketResolver.current_qr_payload(ticket, %{}, auth_ctx(stranger))
    end
  end

  defp auth_ctx(user), do: %{context: %{current_user: user}}
end
