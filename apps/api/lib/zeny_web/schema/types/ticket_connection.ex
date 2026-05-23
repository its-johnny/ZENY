defmodule ZenyWeb.Schema.Types.TicketConnection do
  @moduledoc """
  Absinthe Relay connection and edge types for Ticket.

  Requirements: 35.2 (cursor-only pagination)
  """

  use Absinthe.Schema.Notation
  use Absinthe.Relay.Schema.Notation, :modern

  connection :ticket, node_type: :ticket do
    edge do
    end
  end

  connection :order, node_type: :order do
    edge do
    end
  end
end
