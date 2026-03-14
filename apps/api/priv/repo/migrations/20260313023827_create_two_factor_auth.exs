defmodule Zeny.Repo.Migrations.CreateTwoFactorAuth do
  use Ecto.Migration

  def up do
    create table(:two_factor_auth, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("gen_random_uuid()")
      add :user_id, references(:users, type: :uuid, on_delete: :delete_all), null: false
      add :secret_encrypted, :text, null: false
      add :backup_codes_encrypted, {:array, :text}, null: false
      add :enabled, :boolean, default: false

      add :created_at, :utc_datetime, null: false, default: fragment("NOW()")
      add :updated_at, :utc_datetime, null: false, default: fragment("NOW()")
    end

    create unique_index(:two_factor_auth, [:user_id])
    create index(:two_factor_auth, [:user_id], name: :idx_two_factor_auth_user)
  end

  def down do
    drop table(:two_factor_auth)
  end
end
