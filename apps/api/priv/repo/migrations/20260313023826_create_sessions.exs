defmodule Zeny.Repo.Migrations.CreateSessions do
  use Ecto.Migration

  def up do
    create table(:sessions, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("gen_random_uuid()")
      add :user_id, references(:users, type: :uuid, on_delete: :delete_all), null: false
      add :device_type, :string, size: 20
      add :device_name, :string, size: 100
      add :ip_address, :string, size: 45
      add :user_agent, :text
      add :last_active_at, :utc_datetime, null: false, default: fragment("NOW()")

      add :created_at, :utc_datetime, null: false, default: fragment("NOW()")
    end

    create index(:sessions, [:user_id], name: :idx_sessions_user)
    create index(:sessions, [:last_active_at], name: :idx_sessions_last_active)
  end

  def down do
    drop table(:sessions)
  end
end
