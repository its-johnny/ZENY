defmodule Zeny.Auth.RefreshToken do
  use Ecto.Schema
  import Ecto.Changeset

  @moduledoc "Schema for stored refresh token hashes."

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "refresh_tokens" do
    belongs_to :user, Zeny.Accounts.User
    field :token_hash, :string
    field :device_info, :map, default: %{}
    field :expires_at, :utc_datetime
    field :created_at, :utc_datetime, autogenerate: {DateTime, :utc_now, []}
  end

  @doc "Changeset for inserting a new refresh token record."
  def changeset(token, attrs) do
    token
    |> cast(attrs, [:user_id, :token_hash, :device_info, :expires_at, :created_at])
    |> validate_required([:user_id, :token_hash, :expires_at])
    |> foreign_key_constraint(:user_id)
  end
end
