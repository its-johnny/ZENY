defmodule ZenyWeb.Schema.Queries.TicketQueries do
  @moduledoc """
  GraphQL query definitions for tickets, orders, and scanner tokens.

  Requirements: 12.1, 35.2
  """

  use Absinthe.Schema.Notation

  alias ZenyWeb.Resolvers.TicketResolver

  object :ticket_queries do
    @desc "Get ticket types for an event"
    field :event_ticket_types, list_of(non_null(:ticket_type)) do
      arg :event_id, non_null(:id)
      resolve &TicketResolver.event_ticket_types/3
    end

    @desc "Get a specific ticket by ID (owner only)"
    field :ticket, :ticket_item do
      arg :id, non_null(:id)
      resolve &TicketResolver.get_ticket/3
    end

    @desc "Get current user's orders"
    field :my_orders, list_of(non_null(:order)) do
      arg :limit, :integer
      arg :offset, :integer
      resolve &TicketResolver.my_orders/3
    end

    @desc "Get a specific order by ID (owner only)"
    field :order, :order do
      arg :id, non_null(:id)
      resolve &TicketResolver.get_order/3
    end

    @desc "List orders for an event (managers only)"
    field :event_orders, non_null(:order_connection) do
      arg :event_id, non_null(:id)
      arg :first, :integer
      arg :after, :string
      resolve &TicketResolver.event_orders/3
    end

    @desc "Get scanner tokens for an event (managers only)"
    field :scanner_tokens, list_of(non_null(:scanner_token_type)) do
      arg :event_id, non_null(:id)
      resolve &TicketResolver.scanner_tokens/3
    end

    @desc "Get scan logs for an event (managers only)"
    field :scan_logs, list_of(non_null(:scan_log_type)) do
      arg :event_id, non_null(:id)
      arg :limit, :integer
      arg :offset, :integer
      resolve &TicketResolver.scan_logs/3
    end
  end
end
