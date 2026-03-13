defmodule Zeny.Repo.Migrations.CreateCompanies do
  use Ecto.Migration

  def up do
    create table(:companies, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("gen_random_uuid()")
      add :name, :string, size: 255, null: false
      add :description, :text
      add :logo_url, :text
      add :contact_email, :string, size: 255, null: false
      add :website, :text
      add :settings, :jsonb, default: fragment("'{}'::jsonb"), null: false

      timestamps(type: :utc_datetime)
    end

    # Check constraints
    create constraint(:companies, :contact_email_format, check: "contact_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$'")

    # Performance indexes
    create index(:companies, [:name])
  end

  def down do
    drop table(:companies)
  end
end