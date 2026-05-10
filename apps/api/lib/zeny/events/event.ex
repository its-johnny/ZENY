defmodule Zeny.Events.Event do
  use Ecto.Schema
  import Ecto.Changeset

  @moduledoc """
  Ecto schema and changesets for the events table.

  Requirements: 12.1, 12.2, 12.3, 12.5, 13.1, 13.3, 13.4, 63.1, 63.2, 63.6
  """

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  @valid_visibilities ~w(draft published archived)
  @valid_categories ~w(music sports arts food tech comedy film fashion other)

  schema "events" do
    field :title, :string
    field :description, :string
    field :category, :string
    field :tags, {:array, :string}, default: []
    field :start_date, :utc_datetime
    field :end_date, :utc_datetime
    field :timezone, :string, default: "Europe/Madrid"
    field :visibility, :string, default: "draft"
    field :metadata, :map, default: %{}

    belongs_to :company, Zeny.Companies.Company
    belongs_to :venue, Zeny.Venues.Venue

    timestamps(type: :utc_datetime)
  end

  @doc "Changeset for creating a new event."
  def creation_changeset(event, attrs) do
    event
    |> cast(attrs, [
      :company_id,
      :venue_id,
      :title,
      :description,
      :category,
      :tags,
      :start_date,
      :end_date,
      :timezone,
      :visibility,
      :metadata
    ])
    |> validate_required([:company_id, :title, :start_date, :end_date])
    |> validate_length(:title, min: 1, max: 255)
    |> validate_inclusion(:visibility, @valid_visibilities)
    |> validate_inclusion(:category, @valid_categories,
      message: "must be one of: #{Enum.join(@valid_categories, ", ")}"
    )
    |> validate_timezone()
    |> validate_date_range()
    |> put_default_visibility()
    |> foreign_key_constraint(:company_id)
    |> foreign_key_constraint(:venue_id)
  end

  @doc "Changeset for updating event fields."
  def update_changeset(event, attrs) do
    event
    |> cast(attrs, [
      :venue_id,
      :title,
      :description,
      :category,
      :tags,
      :start_date,
      :end_date,
      :timezone,
      :metadata
    ])
    |> validate_length(:title, min: 1, max: 255)
    |> validate_inclusion(:category, @valid_categories,
      message: "must be one of: #{Enum.join(@valid_categories, ", ")}"
    )
    |> validate_timezone()
    |> validate_date_range()
    |> foreign_key_constraint(:venue_id)
  end

  @doc "Changeset for changing event visibility."
  def visibility_changeset(event, visibility) do
    event
    |> cast(%{visibility: visibility}, [:visibility])
    |> validate_required([:visibility])
    |> validate_inclusion(:visibility, @valid_visibilities)
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp validate_date_range(changeset) do
    start_date = get_field(changeset, :start_date)
    end_date = get_field(changeset, :end_date)

    if start_date && end_date && DateTime.compare(start_date, end_date) != :lt do
      add_error(changeset, :end_date, "must be after start_date")
    else
      changeset
    end
  end

  defp put_default_visibility(changeset) do
    case get_field(changeset, :visibility) do
      nil -> put_change(changeset, :visibility, "draft")
      _ -> changeset
    end
  end

  defp validate_timezone(changeset) do
    case get_change(changeset, :timezone) do
      nil ->
        changeset

      timezone ->
        if Zeny.Timezone.valid_timezone?(timezone) do
          changeset
        else
          add_error(changeset, :timezone, "is not a valid IANA timezone identifier")
        end
    end
  end
end
