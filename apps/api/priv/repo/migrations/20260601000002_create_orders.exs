defmodule Zeny.Repo.Migrations.CreateOrders do
  use Ecto.Migration

  def change do
    create table(:orders, primary_key: false) do
      add :id, :binary_id, primary_key: true
      add :user_id, references(:users, type: :binary_id, on_delete: :restrict), null: false
      add :event_id, references(:events, type: :binary_id, on_delete: :restrict), null: false
      add :total_amount, :integer, null: false, default: 0
      add :currency, :string, null: false, default: "EUR"
      add :status, :string, null: false, default: "pending"
      add :payment_provider, :string
      add :payment_id, :string
      add :metadata, :map, default: %{}
      add :expires_at, :utc_datetime

      timestamps(type: :utc_datetime)
    end

    create index(:orders, [:user_id])
    create index(:orders, [:event_id])
    create index(:orders, [:status])
    create index(:orders, [:payment_id])

    create constraint(:orders, :total_amount_non_negative, check: "total_amount >= 0")

    create constraint(:orders, :order_status_valid,
      check: "status IN ('pending', 'paid', 'failed', 'refunded', 'expired')"
    )
  end
end
