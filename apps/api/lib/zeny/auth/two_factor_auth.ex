defmodule Zeny.Auth.TwoFactorAuth do
  use Ecto.Schema
  import Ecto.Changeset

  @moduledoc "Schema for two-factor authentication records."

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "two_factor_auth" do
    field :user_id, :binary_id
    field :secret_encrypted, :string
    field :backup_codes_encrypted, {:array, :string}
    field :enabled, :boolean, default: false

    field :created_at, :utc_datetime
    field :updated_at, :utc_datetime
  end

  @doc "Changeset for inserting or updating a 2FA record."
  def changeset(record, attrs) do
    record
    |> cast(attrs, [:user_id, :secret_encrypted, :backup_codes_encrypted, :enabled, :created_at, :updated_at])
    |> validate_required([:user_id, :secret_encrypted, :backup_codes_encrypted])
    |> unique_constraint(:user_id)
  end
end
