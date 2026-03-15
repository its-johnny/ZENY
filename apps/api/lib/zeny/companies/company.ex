defmodule Zeny.Companies.Company do
  use Ecto.Schema
  import Ecto.Changeset

  @moduledoc """
  Ecto schema and changesets for the companies table.

  Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7
  """

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "companies" do
    field :name, :string
    field :description, :string
    field :logo_url, :string
    field :contact_email, :string
    field :website, :string
    field :settings, :map, default: %{}

    timestamps(type: :utc_datetime)
  end

  @doc "Changeset for creating a new company."
  def creation_changeset(company, attrs) do
    company
    |> cast(attrs, [:name, :description, :contact_email, :website, :settings])
    |> validate_required([:name, :contact_email])
    |> validate_length(:name, min: 1, max: 255)
    |> validate_format(:contact_email, ~r/^[^\s]+@[^\s]+\.[^\s]+$/,
      message: "must be a valid email address"
    )
  end

  @doc "Changeset for updating company profile fields."
  def update_changeset(company, attrs) do
    company
    |> cast(attrs, [:name, :description, :contact_email, :website, :settings])
    |> validate_length(:name, min: 1, max: 255)
    |> validate_format(:contact_email, ~r/^[^\s]+@[^\s]+\.[^\s]+$/,
      message: "must be a valid email address"
    )
  end

  @doc "Changeset for updating the company logo URL."
  def logo_changeset(company, attrs) do
    cast(company, attrs, [:logo_url])
  end
end
