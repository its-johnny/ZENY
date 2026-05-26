defmodule Zeny.Tickets.Order do
  @moduledoc """
  Ecto schema and changesets for the orders table.

  An order represents a purchase transaction containing one or more tickets
  for a specific event.

  Requirements: 12.1
  """

  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  @valid_statuses ~w(pending paid failed refunded expired)
  @valid_currencies ~w(EUR USD GBP)
  @valid_providers ~w(stripe redsys paypal free demo)

  schema "orders" do
    field :total_amount, :integer, default: 0
    field :currency, :string, default: "EUR"
    field :status, :string, default: "pending"
    field :payment_provider, :string
    field :payment_id, :string
    field :metadata, :map, default: %{}
    field :expires_at, :utc_datetime

    # Non-persisted: returned to the client immediately after purchase so the
    # browser/app can mount Stripe Elements. Never read back from the DB.
    field :client_secret, :string, virtual: true

    belongs_to :user, Zeny.Accounts.User
    belongs_to :event, Zeny.Events.Event
    has_many :tickets, Zeny.Tickets.Ticket

    timestamps(type: :utc_datetime)
  end

  @doc "Changeset for creating a new order."
  def creation_changeset(order, attrs) do
    order
    |> cast(attrs, [
      :user_id,
      :event_id,
      :total_amount,
      :currency,
      :payment_provider,
      :expires_at,
      :metadata
    ])
    |> validate_required([:user_id, :event_id, :total_amount, :currency])
    |> validate_number(:total_amount, greater_than_or_equal_to: 0)
    |> validate_inclusion(:currency, @valid_currencies)
    |> validate_inclusion(:payment_provider, @valid_providers)
    |> put_change(:status, "pending")
    |> foreign_key_constraint(:user_id)
    |> foreign_key_constraint(:event_id)
    |> check_constraint(:total_amount_non_negative, name: :total_amount_non_negative)
    |> check_constraint(:order_status_valid, name: :order_status_valid)
  end

  @doc "Changeset for updating order status (e.g. pending → paid)."
  def status_changeset(order, status) do
    order
    |> cast(%{status: status}, [:status])
    |> validate_required([:status])
    |> validate_inclusion(:status, @valid_statuses)
    |> check_constraint(:order_status_valid, name: :order_status_valid)
  end

  @doc "Changeset for recording payment details after successful payment."
  def payment_changeset(order, attrs) do
    order
    |> cast(attrs, [:status, :payment_id, :payment_provider])
    |> validate_required([:status, :payment_id, :payment_provider])
    |> validate_inclusion(:status, @valid_statuses)
    |> validate_inclusion(:payment_provider, @valid_providers)
    |> check_constraint(:order_status_valid, name: :order_status_valid)
  end
end
