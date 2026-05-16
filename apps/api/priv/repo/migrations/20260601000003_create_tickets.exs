defmodule Zeny.Repo.Migrations.CreateTickets do
  use Ecto.Migration

  def change do
    create table(:tickets, primary_key: false) do
      add :id, :binary_id, primary_key: true
      add :ticket_type_id, references(:ticket_types, type: :binary_id, on_delete: :restrict), null: false
      add :user_id, references(:users, type: :binary_id, on_delete: :restrict), null: false
      add :order_id, references(:orders, type: :binary_id, on_delete: :restrict)
      add :status, :string, null: false, default: "active"
      add :qr_code_hash, :string
      add :totp_secret_encrypted, :text
      add :validated_at, :utc_datetime
      add :validated_by, :string
      add :metadata, :map, default: %{}

      timestamps(type: :utc_datetime)
    end

    create index(:tickets, [:ticket_type_id])
    create index(:tickets, [:user_id])
    create index(:tickets, [:order_id])
    create index(:tickets, [:qr_code_hash])
    create index(:tickets, [:status])

    create constraint(:tickets, :ticket_status_valid,
      check: "status IN ('pending', 'active', 'used', 'cancelled', 'refunded')"
    )
  end
end
