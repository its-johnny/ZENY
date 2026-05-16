defmodule Zeny.Repo.Migrations.CreateScannerTokens do
  use Ecto.Migration

  def change do
    create table(:scanner_tokens, primary_key: false) do
      add :id, :binary_id, primary_key: true
      add :event_id, references(:events, type: :binary_id, on_delete: :delete_all), null: false
      add :label, :string, null: false
      add :token_hash, :string, null: false
      add :entrance_zone, :string
      add :valid_from, :utc_datetime, null: false
      add :valid_until, :utc_datetime, null: false
      add :revoked_at, :utc_datetime
      add :scan_count, :integer, null: false, default: 0
      add :last_used_at, :utc_datetime
      add :created_by_id, references(:users, type: :binary_id, on_delete: :nilify_all)

      timestamps(type: :utc_datetime)
    end

    create index(:scanner_tokens, [:event_id])
    create unique_index(:scanner_tokens, [:token_hash])
    create index(:scanner_tokens, [:valid_from, :valid_until])
  end
end
