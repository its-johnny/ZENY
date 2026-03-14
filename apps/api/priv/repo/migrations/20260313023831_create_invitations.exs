defmodule Zeny.Repo.Migrations.CreateInvitations do
  use Ecto.Migration

  def up do
    create table(:invitations, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("gen_random_uuid()")
      add :company_id, references(:companies, type: :uuid, on_delete: :delete_all), null: false
      add :email, :string, size: 255, null: false
      add :role, :string, size: 20, null: false
      add :token_hash, :string, size: 255, null: false
      add :invited_by_id, references(:users, type: :uuid, on_delete: :delete_all), null: false
      add :expires_at, :utc_datetime, null: false
      add :accepted_at, :utc_datetime

      add :created_at, :utc_datetime, null: false, default: fragment("NOW()")
    end

    create constraint(:invitations, :role_valid,
      check: "role IN ('MANAGER', 'COMPANY_ADMIN')"
    )

    create unique_index(:invitations, [:token_hash])
    create index(:invitations, [:company_id], name: :idx_invitations_company)
    create index(:invitations, [:email], name: :idx_invitations_email)
    create index(:invitations, [:expires_at], name: :idx_invitations_expires)
  end

  def down do
    drop table(:invitations)
  end
end
