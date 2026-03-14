defmodule Zeny.Repo.Migrations.CreateVenues do
  use Ecto.Migration

  def up do
    create table(:venues, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("gen_random_uuid()")
      add :company_id, references(:companies, type: :uuid, on_delete: :delete_all), null: false
      add :name, :string, size: 255, null: false
      add :address, :text, null: false
      add :capacity, :integer
      add :layout_type, :string, size: 20
      add :latitude, :decimal, precision: 10, scale: 8
      add :longitude, :decimal, precision: 11, scale: 8
      add :metadata, :jsonb, default: fragment("'{}'::jsonb")

      timestamps(type: :utc_datetime)
    end

    # Check constraints
    create constraint(:venues, :capacity_positive, check: "capacity IS NULL OR capacity > 0")
    create constraint(:venues, :layout_type_valid, check: "layout_type IN ('general_admission', 'seated', 'mixed')")

    # Performance indexes
    create index(:venues, [:company_id])

    # Spatial index on coordinates (partial — only when coordinates are present)
    create index(:venues, [:latitude, :longitude],
      where: "latitude IS NOT NULL AND longitude IS NOT NULL",
      name: :idx_venues_location
    )
  end

  def down do
    drop table(:venues)
  end
end
