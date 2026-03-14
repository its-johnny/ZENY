defmodule Zeny.Repo.Migrations.CreatePasswordResetTokens do
  use Ecto.Migration

  def up do
    create table(:password_reset_tokens, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("gen_random_uuid()")
      add :user_id, references(:users, type: :uuid, on_delete: :delete_all), null: false
      add :token_hash, :string, size: 255, null: false
      add :expires_at, :utc_datetime, null: false
      add :used_at, :utc_datetime

      add :created_at, :utc_datetime, null: false, default: fragment("NOW()")
    end

    create unique_index(:password_reset_tokens, [:token_hash])
    create index(:password_reset_tokens, [:user_id], name: :idx_password_reset_tokens_user)
    create index(:password_reset_tokens, [:expires_at], name: :idx_password_reset_tokens_expires)
  end

  def down do
    drop table(:password_reset_tokens)
  end
end
