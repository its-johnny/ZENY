defmodule Zeny.Accounts.Session do
  use Ecto.Schema
  import Ecto.Changeset

  @moduledoc "Schema for user sessions tracking active logins."

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "sessions" do
    belongs_to :user, Zeny.Accounts.User

    field :device_type, :string
    field :device_name, :string
    field :ip_address, :string
    field :user_agent, :string
    field :last_active_at, :utc_datetime
    field :created_at, :utc_datetime
  end

  @doc "Changeset for creating a new session."
  def changeset(session, attrs) do
    session
    |> cast(attrs, [:user_id, :device_type, :device_name, :ip_address, :user_agent,
                    :last_active_at, :created_at])
    |> validate_required([:user_id])
    |> foreign_key_constraint(:user_id)
  end
end
