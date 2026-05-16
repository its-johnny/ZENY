defmodule Zeny.Tickets.TicketType do
  @moduledoc """
  Ecto schema and changesets for the ticket_types table.

  A ticket type defines a category of tickets for an event (e.g. General Admission,
  VIP, Early Bird) with pricing, quantity limits, and sale windows.

  Requirements: 12.1
  """

  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  @valid_currencies ~w(EUR USD GBP)

  schema "ticket_types" do
    field :name, :string
    field :description, :string
    field :price, :integer, default: 0
    field :currency, :string, default: "EUR"
    field :quantity, :integer
    field :sold_count, :integer, default: 0
    field :sale_start, :utc_datetime
    field :sale_end, :utc_datetime
    field :metadata, :map, default: %{}

    belongs_to :event, Zeny.Events.Event

    timestamps(type: :utc_datetime)
  end

  @doc "Changeset for creating a new ticket type."
  def creation_changeset(ticket_type, attrs) do
    ticket_type
    |> cast(attrs, [
      :event_id,
      :name,
      :description,
      :price,
      :currency,
      :quantity,
      :sale_start,
      :sale_end,
      :metadata
    ])
    |> validate_required([:event_id, :name, :quantity])
    |> validate_length(:name, min: 1, max: 255)
    |> validate_number(:price, greater_than_or_equal_to: 0)
    |> validate_number(:quantity, greater_than: 0)
    |> validate_inclusion(:currency, @valid_currencies)
    |> validate_sale_dates()
    |> foreign_key_constraint(:event_id)
    |> check_constraint(:price_non_negative, name: :price_non_negative)
    |> check_constraint(:quantity_positive, name: :quantity_positive)
    |> check_constraint(:sale_dates_valid, name: :sale_dates_valid)
  end

  @doc "Changeset for updating a ticket type."
  def update_changeset(ticket_type, attrs) do
    ticket_type
    |> cast(attrs, [
      :name,
      :description,
      :price,
      :currency,
      :quantity,
      :sale_start,
      :sale_end,
      :metadata
    ])
    |> validate_length(:name, min: 1, max: 255)
    |> validate_number(:price, greater_than_or_equal_to: 0)
    |> validate_number(:quantity, greater_than: 0)
    |> validate_inclusion(:currency, @valid_currencies)
    |> validate_sale_dates()
    |> check_constraint(:price_non_negative, name: :price_non_negative)
    |> check_constraint(:quantity_positive, name: :quantity_positive)
    |> check_constraint(:sale_dates_valid, name: :sale_dates_valid)
  end

  @doc "Changeset for incrementing sold_count atomically."
  def increment_sold_changeset(ticket_type, count \\ 1) do
    ticket_type
    |> change(%{sold_count: ticket_type.sold_count + count})
    |> check_constraint(:sold_count_non_negative, name: :sold_count_non_negative)
  end

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp validate_sale_dates(changeset) do
    sale_start = get_field(changeset, :sale_start)
    sale_end = get_field(changeset, :sale_end)

    if sale_start && sale_end && DateTime.compare(sale_start, sale_end) != :lt do
      add_error(changeset, :sale_end, "must be after sale_start")
    else
      changeset
    end
  end
end
