defmodule Zeny.Repo.Migrations.CreateUserCompanyRoles do
  use Ecto.Migration

  def up do
    create table(:user_company_roles, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("gen_random_uuid()")
      add :user_id, references(:users, type: :uuid, on_delete: :delete_all), null: false
      add :company_id, references(:companies, type: :uuid, on_delete: :delete_all), null: false
      add :role, :string, size: 20, null: false

      add :created_at, :utc_datetime, null: false, default: fragment("NOW()")
    end

    # Unique constraint - a user can only have one role per company
    create unique_index(:user_company_roles, [:user_id, :company_id], name: :unique_user_company)

    # Check constraint for valid roles
    create constraint(:user_company_roles, :role_valid, check: "role IN ('MANAGER', 'COMPANY_ADMIN')")

    # Performance indexes for efficient lookups
    create index(:user_company_roles, [:user_id])
    create index(:user_company_roles, [:company_id])
  end

  def down do
    drop table(:user_company_roles)
  end
end
