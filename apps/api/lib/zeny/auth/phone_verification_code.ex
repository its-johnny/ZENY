defmodule Zeny.Auth.PhoneVerificationCode do
  use Ecto.Schema
  import Ecto.Changeset

  @moduledoc "Schema for phone verification OTP codes."

  @primary_key {:id, :binary_id, autogenerate: true}

  schema "phone_verification_codes" do
    field :phone, :string
    field :code_hash, :string
    field :attempts, :integer, default: 0
    field :expires_at, :utc_datetime
    field :verified_at, :utc_datetime
    field :created_at, :utc_datetime
  end

  @doc "Changeset for inserting a new phone verification code."
  def changeset(record, attrs) do
    record
    |> cast(attrs, [:phone, :code_hash, :attempts, :expires_at, :verified_at, :created_at])
    |> validate_required([:phone, :code_hash, :expires_at])
  end
end
