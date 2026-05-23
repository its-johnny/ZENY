defmodule ZenyWeb.Schema.Types.TicketTypes do
  @moduledoc """
  GraphQL type definitions for tickets, orders, and scanner tokens.

  Requirements: 12.1, 35.2
  """

  use Absinthe.Schema.Notation
  use Absinthe.Relay.Schema.Notation, :modern

  alias ZenyWeb.Resolvers.TicketResolver

  @desc "Ticket status"
  enum :ticket_status do
    value :pending, description: "Payment pending"
    value :active, description: "Valid and ready to use"
    value :used, description: "Already scanned/validated"
    value :cancelled, description: "Cancelled by user or system"
    value :refunded, description: "Refunded"
  end

  @desc "Order status"
  enum :order_status do
    value :pending, description: "Awaiting payment"
    value :paid, description: "Payment confirmed"
    value :failed, description: "Payment failed"
    value :refunded, description: "Order refunded"
    value :expired, description: "Reservation expired"
  end

  @desc "Scan result"
  enum :scan_result do
    value :valid, description: "Ticket is valid"
    value :already_used, description: "Ticket was already scanned"
    value :invalid, description: "Ticket is invalid"
    value :not_in_cache, description: "Ticket not found in offline cache"
    value :conflict, description: "Duplicate scan conflict"
  end

  @desc "A ticket type defines pricing and availability for an event"
  object :ticket_type do
    field :id, non_null(:id)
    field :name, non_null(:string)
    field :description, :string
    field :price, non_null(:integer), description: "Price in smallest currency unit (cents)"
    field :currency, non_null(:string)
    field :quantity, non_null(:integer)
    field :sold_count, non_null(:integer)
    field :sale_start, :datetime
    field :sale_end, :datetime

    field :available, non_null(:integer) do
      resolve fn ticket_type, _, _ ->
        {:ok, ticket_type.quantity - ticket_type.sold_count}
      end
    end

    field :event_id, non_null(:id)
    field :inserted_at, non_null(:datetime)
    field :updated_at, non_null(:datetime)
  end

  @desc "A ticket representing admission to an event"
  object :ticket_item do
    field :id, non_null(:id)

    field :status, non_null(:ticket_status) do
      resolve fn ticket, _, _ -> {:ok, String.to_existing_atom(ticket.status)} end
    end

    field :qr_code_hash, :string

    field :current_qr_payload, :ticket_qr_payload do
      resolve &TicketResolver.current_qr_payload/3
    end

    field :validated_at, :datetime
    field :validated_by, :string
    field :ticket_type, :ticket_type

    field :event, :event do
      resolve fn ticket, _, _ ->
        ticket = Zeny.Repo.preload(ticket, ticket_type: :event)
        {:ok, ticket.ticket_type && ticket.ticket_type.event}
      end
    end

    field :user_id, non_null(:id)
    field :order_id, :id
    field :inserted_at, non_null(:datetime)
    field :updated_at, non_null(:datetime)
  end

  @desc "Current short-lived QR payload for scanner validation"
  object :ticket_qr_payload do
    field :payload, non_null(:string)
    field :expires_at, non_null(:datetime)
  end

  @desc "A purchase order containing one or more tickets"
  object :order do
    field :id, non_null(:id)
    field :total_amount, non_null(:integer), description: "Total in smallest currency unit"
    field :currency, non_null(:string)

    field :status, non_null(:order_status) do
      resolve fn order, _, _ -> {:ok, String.to_existing_atom(order.status)} end
    end

    field :payment_provider, :string
    field :payment_id, :string

    field :client_secret, :string,
      description: "Stripe PaymentIntent client_secret. Only present immediately after purchase."

    field :expires_at, :datetime
    field :tickets, list_of(non_null(:ticket_item))
    field :event_id, non_null(:id)

    field :event, :event do
      resolve fn order, _, _ ->
        order = Zeny.Repo.preload(order, :event)
        {:ok, order.event}
      end
    end

    field :user_id, non_null(:id)

    field :user, :user do
      resolve fn order, _, _ ->
        order = Zeny.Repo.preload(order, :user)
        {:ok, order.user}
      end
    end

    field :inserted_at, non_null(:datetime)
    field :updated_at, non_null(:datetime)
  end

  @desc "A scanner token for event entrance validation"
  object :scanner_token_type do
    field :id, non_null(:id)
    field :label, non_null(:string)
    field :entrance_zone, :string
    field :valid_from, non_null(:datetime)
    field :valid_until, non_null(:datetime)
    field :revoked_at, :datetime
    field :scan_count, non_null(:integer)
    field :last_used_at, :datetime
    field :event_id, non_null(:id)
    field :inserted_at, non_null(:datetime)
  end

  @desc "Scanner token with the raw token value (returned only on creation)"
  object :scanner_token_with_value do
    field :scanner_token, non_null(:scanner_token_type)
    field :raw_token, non_null(:string), description: "The raw token value — shown only once"
  end

  @desc "A scan log entry"
  object :scan_log_type do
    field :id, non_null(:id)
    field :ticket_id, :id
    field :event_id, non_null(:id)
    field :scanner_token_id, :id
    field :device_id, :string

    field :result, non_null(:scan_result) do
      resolve fn scan_log, _, _ -> {:ok, String.to_existing_atom(scan_log.result)} end
    end

    field :method, non_null(:string)
    field :scanned_at, non_null(:datetime)
    field :synced_at, :datetime
  end

  # ---------------------------------------------------------------------------
  # Inputs
  # ---------------------------------------------------------------------------

  @desc "Input for creating a ticket type"
  input_object :create_ticket_type_input do
    field :name, non_null(:string)
    field :description, :string
    field :price, :integer
    field :currency, :string
    field :quantity, non_null(:integer)
    field :sale_start, :datetime
    field :sale_end, :datetime
  end

  @desc "Input for updating a ticket type"
  input_object :update_ticket_type_input do
    field :name, :string
    field :description, :string
    field :price, :integer
    field :currency, :string
    field :quantity, :integer
    field :sale_start, :datetime
    field :sale_end, :datetime
  end

  @desc "Input for purchasing tickets"
  input_object :purchase_tickets_input do
    field :event_id, non_null(:id)
    field :items, non_null(list_of(non_null(:purchase_item_input)))
  end

  @desc "A single item in a purchase (ticket type + quantity)"
  input_object :purchase_item_input do
    field :ticket_type_id, non_null(:id)
    field :quantity, non_null(:integer)
  end

  @desc "Input for creating a scanner token"
  input_object :create_scanner_token_input do
    field :label, non_null(:string)
    field :token, :string, description: "Optional custom token value (auto-generated if omitted)"
    field :entrance_zone, :string
    field :valid_from, non_null(:datetime)
    field :valid_until, non_null(:datetime)
  end
end
