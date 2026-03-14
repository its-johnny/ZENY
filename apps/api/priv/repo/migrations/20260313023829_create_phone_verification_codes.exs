defmodule Zeny.Repo.Migrations.CreatePhoneVerificationCodes do
  use Ecto.Migration

  def up do
    create table(:phone_verification_codes, primary_key: false) do
      add :id, :uuid, primary_key: true, default: fragment("gen_random_uuid()")
      add :phone, :string, size: 20, null: false
      add :code_hash, :string, size: 255, null: false
      add :attempts, :integer, default: 0
      add :expires_at, :utc_datetime, null: false
      add :verified_at, :utc_datetime

      add :created_at, :utc_datetime, null: false, default: fragment("NOW()")
    end

    create index(:phone_verification_codes, [:phone], name: :idx_phone_verification_codes_phone)
    create index(:phone_verification_codes, [:expires_at], name: :idx_phone_verification_codes_expires)
  end

  def down do
    drop table(:phone_verification_codes)
  end
end
