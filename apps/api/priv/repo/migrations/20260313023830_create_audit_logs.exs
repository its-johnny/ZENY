defmodule Zeny.Repo.Migrations.CreateAuditLogs do
  use Ecto.Migration

  def up do
    create table(:audit_logs, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("gen_random_uuid()")
      add :user_id, references(:users, type: :uuid, on_delete: :nilify_all)
      add :action, :string, size: 100, null: false
      add :resource_type, :string, size: 50, null: false
      add :resource_id, :uuid
      add :metadata, :jsonb, default: fragment("'{}'::jsonb")

      add :created_at, :utc_datetime, null: false, default: fragment("NOW()")
    end

    create index(:audit_logs, [:user_id], name: :idx_audit_logs_user_id)
    create index(:audit_logs, [:user_id, :created_at], name: :idx_audit_logs_user_created)
    create index(:audit_logs, [:resource_type, :resource_id], name: :idx_audit_logs_resource)
    create index(:audit_logs, [:created_at], name: :idx_audit_logs_created)
  end

  def down do
    drop table(:audit_logs)
  end
end
