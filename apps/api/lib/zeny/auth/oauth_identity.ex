defmodule Zeny.Auth.OAuthIdentity do
  use Ecto.Schema
  import Ecto.Changeset

  @moduledoc "Schema for linking OAuth provider identities to ZENY user accounts."

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "oauth_identities" do
    field :provider, :string
    field :uid, :string

    belongs_to :user, Zeny.Accounts.User

    timestamps(type: :utc_datetime)
  end

  @doc "Changeset for creating an OAuth identity link."
  def changeset(identity, attrs) do
    identity
    |> cast(attrs, [:user_id, :provider, :uid])
    |> validate_required([:user_id, :provider, :uid])
    |> validate_inclusion(:provider, ["google", "apple"])
    |> unique_constraint([:provider, :uid])
    |> foreign_key_constraint(:user_id)
  end
end
