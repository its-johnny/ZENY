defmodule Zeny.Repo.Migrations.CreateScanLogs do
  use Ecto.Migration

  def change do
    create table(:scan_logs, primary_key: false) do
      add :id, :binary_id, primary_key: true
      add :ticket_id, references(:tickets, type: :binary_id, on_delete: :nilify_all)
      add :event_id, references(:events, type: :binary_id, on_delete: :nilify_all), null: false
      add :scanner_token_id, references(:scanner_tokens, type: :binary_id, on_delete: :nilify_all)
      add :device_id, :string
      add :result, :string, null: false
      add :method, :string, null: false, default: "qr"
      add :scanned_at, :utc_datetime, null: false
      add :synced_at, :utc_datetime
      add :metadata, :map, default: %{}

      timestamps(type: :utc_datetime)
    end

    create index(:scan_logs, [:ticket_id])
    create index(:scan_logs, [:event_id])
    create index(:scan_logs, [:scanner_token_id])
    create index(:scan_logs, [:scanned_at])

    create constraint(:scan_logs, :scan_result_valid,
      check: "result IN ('valid', 'already_used', 'invalid', 'not_in_cache', 'conflict')"
    )

    create constraint(:scan_logs, :scan_method_valid,
      check: "method IN ('qr', 'manual', 'nfc')"
    )
  end
end
