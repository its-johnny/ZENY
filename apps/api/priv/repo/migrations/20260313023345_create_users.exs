defmodule Zeny.Repo.Migrations.CreateUsers do
  use Ecto.Migration

  def up do
    create table(:users, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("gen_random_uuid()")
      add :email, :string, size: 255, null: false
      add :username, :string, size: 50, null: false
      add :password_hash, :string, size: 255, null: true
      add :phone, :string, size: 20
      add :phone_verified, :boolean, default: false, null: false
      add :avatar_url, :text
      add :language, :string, size: 2, default: "ES", null: false
      add :theme, :string, size: 10, default: "dark", null: false
      add :notification_preferences, :jsonb, default: fragment("'{\"email\": true, \"push\": true, \"sms\": false}'::jsonb"), null: false
      add :global_role, :string, size: 20, default: "USER", null: false
      add :verified_at, :utc_datetime
      add :locked_until, :utc_datetime
      add :failed_login_attempts, :integer, default: 0, null: false

      timestamps(type: :utc_datetime)
    end

    # Unique constraints
    create unique_index(:users, [:email])
    create unique_index(:users, [:username])

    # Check constraints
    create constraint(:users, :email_format, check: "email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$'")
    create constraint(:users, :username_length, check: "char_length(username) >= 3 AND char_length(username) <= 30")
    create constraint(:users, :language_valid, check: "language IN ('ES', 'EN')")
    create constraint(:users, :theme_valid, check: "theme IN ('dark', 'light')")
    create constraint(:users, :global_role_valid, check: "global_role IN ('USER', 'SUPPORT', 'SUPERADMIN')")

    # Performance indexes
    create index(:users, [:email])
    create index(:users, [:username])
    create index(:users, [:phone], where: "phone IS NOT NULL")
    create index(:users, [:global_role], where: "global_role != 'USER'")
  end

  def down do
    drop table(:users)
  end
end
