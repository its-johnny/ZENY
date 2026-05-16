defmodule Zeny.Repo.Migrations.CreateTicketTypes do
  use Ecto.Migration

  def change do
    create table(:ticket_types, primary_key: false) do
      add :id, :binary_id, primary_key: true
      add :event_id, references(:events, type: :binary_id, on_delete: :delete_all), null: false
      add :name, :string, null: false
      add :description, :text
      add :price, :integer, null: false, default: 0
      add :currency, :string, null: false, default: "EUR"
      add :quantity, :integer, null: false
      add :sold_count, :integer, null: false, default: 0
      add :sale_start, :utc_datetime
      add :sale_end, :utc_datetime
      add :metadata, :map, default: %{}

      timestamps(type: :utc_datetime)
    end

    create index(:ticket_types, [:event_id])
    create constraint(:ticket_types, :price_non_negative, check: "price >= 0")
    create constraint(:ticket_types, :quantity_positive, check: "quantity > 0")
    create constraint(:ticket_types, :sold_count_non_negative, check: "sold_count >= 0")

    create constraint(:ticket_types, :sale_dates_valid,
      check: "sale_start IS NULL OR sale_end IS NULL OR sale_start < sale_end"
    )
  end
end
