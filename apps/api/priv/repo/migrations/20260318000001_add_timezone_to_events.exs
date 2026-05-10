defmodule Zeny.Repo.Migrations.AddTimezoneToEvents do
  use Ecto.Migration

  def change do
    alter table(:events) do
      add :timezone, :string, size: 50, default: "Europe/Madrid"
    end
  end
end
