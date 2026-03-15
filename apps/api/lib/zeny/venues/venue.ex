defmodule Zeny.Venues.Venue do
  use Ecto.Schema
  import Ecto.Changeset

  @moduledoc """
  Ecto schema and changesets for the venues table.

  Requirements: 14.1, 14.2, 14.3, 14.4, 14.7
  """

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  @valid_layout_types ~w(general_admission seated mixed)

  schema "venues" do
    field :name, :string
    field :address, :string
    field :capacity, :integer
    field :layout_type, :string
    field :latitude, :decimal
    field :longitude, :decimal
    field :metadata, :map, default: %{}

    belongs_to :company, Zeny.Companies.Company

    timestamps(type: :utc_datetime)
  end

  @doc "Changeset for creating a new venue."
  def creation_changeset(venue, attrs) do
    venue
    |> cast(attrs, [:company_id, :name, :address, :capacity, :layout_type, :latitude, :longitude, :metadata])
    |> validate_required([:company_id, :name, :address])
    |> validate_length(:name, min: 1, max: 255)
    |> validate_number(:capacity, greater_than: 0, message: "must be a positive integer")
    |> validate_inclusion(:layout_type, @valid_layout_types,
      message: "must be one of: general_admission, seated, mixed"
    )
    |> foreign_key_constraint(:company_id)
  end

  @doc "Changeset for updating venue fields."
  def update_changeset(venue, attrs) do
    venue
    |> cast(attrs, [:name, :address, :capacity, :layout_type, :latitude, :longitude, :metadata])
    |> validate_length(:name, min: 1, max: 255)
    |> validate_number(:capacity, greater_than: 0, message: "must be a positive integer")
    |> validate_inclusion(:layout_type, @valid_layout_types,
      message: "must be one of: general_admission, seated, mixed"
    )
  end
end
