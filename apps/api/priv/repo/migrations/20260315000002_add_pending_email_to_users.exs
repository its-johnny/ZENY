defmodule Zeny.Repo.Migrations.AddPendingEmailToUsers do
  use Ecto.Migration

  def up do
    alter table(:users) do
      add :pending_email, :string
    end
  end

  def down do
    alter table(:users) do
      remove :pending_email
    end
  end
end
