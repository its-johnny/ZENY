defmodule Zeny.Auth.PasswordResetToken do
  use Ecto.Schema
  import Ecto.Changeset

  @moduledoc "Schema for password reset tokens."

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "password_reset_tokens" do
    belongs_to :user, Zeny.Accounts.User
    field :token_hash, :string
    field :expires_at, :utc_datetime
    field :used_at, :utc_datetime
    field :created_at, :utc_datetime
  end

  @doc "Changeset for inserting a new password reset token."
  def changeset(token, attrs) do
    token
    |> cast(attrs, [:user_id, :token_hash, :expires_at, :used_at, :created_at])
    |> validate_required([:user_id, :token_hash, :expires_at])
    |> unique_constraint(:token_hash)
    |> foreign_key_constraint(:user_id)
  end
end
