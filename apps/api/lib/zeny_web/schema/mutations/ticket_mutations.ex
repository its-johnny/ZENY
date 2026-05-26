defmodule ZenyWeb.Schema.Mutations.TicketMutations do
  @moduledoc """
  GraphQL mutation definitions for tickets, orders, and scanner tokens.

  Requirements: 12.1, 35.2
  """

  use Absinthe.Schema.Notation

  alias ZenyWeb.Resolvers.TicketResolver

  object :ticket_mutations do
    @desc "Create a ticket type for an event (managers only)"
    field :create_ticket_type, :ticket_type do
      arg :event_id, non_null(:id)
      arg :input, non_null(:create_ticket_type_input)
      resolve &TicketResolver.create_ticket_type/3
    end

    @desc "Update a ticket type (managers only)"
    field :update_ticket_type, :ticket_type do
      arg :id, non_null(:id)
      arg :input, non_null(:update_ticket_type_input)
      resolve &TicketResolver.update_ticket_type/3
    end

    @desc "Delete a ticket type (managers only, no sold tickets)"
    field :delete_ticket_type, :ticket_type do
      arg :id, non_null(:id)
      resolve &TicketResolver.delete_ticket_type/3
    end

    @desc "Purchase tickets for an event"
    field :purchase_tickets, :order do
      arg :input, non_null(:purchase_tickets_input)
      resolve &TicketResolver.purchase_tickets/3
    end

    @desc "Cancel a ticket (owner only)"
    field :cancel_ticket, :ticket_item do
      arg :id, non_null(:id)
      resolve &TicketResolver.cancel_ticket/3
    end

    @desc "Confirm an order in DEMO mode without Stripe (requires DEMO_MODE)"
    field :confirm_demo_order, :order do
      arg :order_id, non_null(:id)
      resolve &TicketResolver.confirm_demo_order/3
    end

    @desc "Create a scanner token for an event (managers only)"
    field :create_scanner_token, :scanner_token_with_value do
      arg :event_id, non_null(:id)
      arg :input, non_null(:create_scanner_token_input)
      resolve &TicketResolver.create_scanner_token/3
    end

    @desc "Revoke a scanner token (managers only)"
    field :revoke_scanner_token, :scanner_token_type do
      arg :id, non_null(:id)
      resolve &TicketResolver.revoke_scanner_token/3
    end
  end
end
