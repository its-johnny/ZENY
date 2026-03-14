defmodule Zeny.Repo.Migrations.CreateRefreshTokens do
  use Ecto.Migration

  def up do
    create table(:refresh_tokens, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("gen_random_uuid()")
      add :user_id, references(:users, type: :uuid, on_delete: :delete_all), null: false
      add :token_hash, :string, size: 255, null: false
      add :device_info, :jsonb
      add :expires_at, :utc_datetime, null: false

      add :created_at, :utc_datetime, null: false, default: fragment("NOW()")
    end

    create unique_index(:refresh_tokens, [:token_hash])
    create index(:refresh_tokens, [:user_id, :expires_at], name: :idx_refresh_tokens_user_expires)
    create index(:refresh_tokens, [:expires_at], name: :idx_refresh_tokens_expires)
  end

  def down do
    drop table(:refresh_tokens)
  end
end
