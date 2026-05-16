defmodule Zeny.Tickets.Ticket do
  @moduledoc """
  Ecto schema and changesets for the tickets table.

  A ticket represents a single admission credential for an event, linked to a
  ticket type and optionally to an order. Each ticket has a unique QR code hash
  and an encrypted TOTP secret for rotating QR validation.

  Requirements: 12.1
  """

  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  @valid_statuses ~w(pending active used cancelled refunded)

  schema "tickets" do
    field :status, :string, default: "active"
    field :qr_code_hash, :string
    field :totp_secret_encrypted, :string
    field :validated_at, :utc_datetime
    field :validated_by, :string
    field :metadata, :map, default: %{}

    belongs_to :ticket_type, Zeny.Tickets.TicketType
    belongs_to :user, Zeny.Accounts.User
    belongs_to :order, Zeny.Tickets.Order

    timestamps(type: :utc_datetime)
  end

  @doc "Changeset for creating a new ticket."
  def creation_changeset(ticket, attrs) do
    ticket
    |> cast(attrs, [
      :ticket_type_id,
      :user_id,
      :order_id,
      :status,
      :qr_code_hash,
      :totp_secret_encrypted,
      :metadata
    ])
    |> validate_required([:ticket_type_id, :user_id])
    |> validate_inclusion(:status, @valid_statuses)
    |> foreign_key_constraint(:ticket_type_id)
    |> foreign_key_constraint(:user_id)
    |> foreign_key_constraint(:order_id)
    |> check_constraint(:ticket_status_valid, name: :ticket_status_valid)
  end

  @doc "Changeset for marking a ticket as used (validated)."
  def validate_changeset(ticket, attrs) do
    ticket
    |> cast(attrs, [:status, :validated_at, :validated_by])
    |> validate_required([:status, :validated_at, :validated_by])
    |> validate_inclusion(:status, @valid_statuses)
    |> check_constraint(:ticket_status_valid, name: :ticket_status_valid)
  end

  @doc "Changeset for changing ticket status (cancel, refund)."
  def status_changeset(ticket, status) do
    ticket
    |> cast(%{status: status}, [:status])
    |> validate_required([:status])
    |> validate_inclusion(:status, @valid_statuses)
    |> check_constraint(:ticket_status_valid, name: :ticket_status_valid)
  end
end
