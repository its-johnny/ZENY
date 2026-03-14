defmodule Zeny.Repo.Migrations.CreateEvents do
  use Ecto.Migration

  def up do
    create table(:events, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("gen_random_uuid()")
      add :company_id, references(:companies, type: :uuid, on_delete: :delete_all), null: false
      add :venue_id, :uuid
      add :title, :string, size: 255, null: false
      add :description, :text
      add :category, :string, size: 50
      add :tags, {:array, :string}, default: []
      add :start_date, :timestamptz, null: false
      add :end_date, :timestamptz, null: false
      add :visibility, :string, size: 20, default: "draft"
      add :metadata, :jsonb, default: fragment("'{}'::jsonb")

      timestamps(type: :utc_datetime)
    end

    # Check constraints
    create constraint(:events, :visibility_valid, check: "visibility IN ('draft', 'published', 'archived')")
    create constraint(:events, :dates_valid, check: "start_date < end_date")

    # Performance indexes
    create index(:events, [:company_id])
    create index(:events, [:venue_id])
    create index(:events, [:visibility])
    create index(:events, [:start_date])
    create index(:events, [:category])
    create index(:events, [:tags], using: :gin)
  end

  def down do
    drop table(:events)
  end
end
