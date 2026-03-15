defmodule Zeny.Audit.Log do
  @moduledoc "Ecto schema for the immutable audit_logs table."

  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  @required_fields ~w(action resource_type created_at)a
  @optional_fields ~w(user_id resource_id metadata)a

  schema "audit_logs" do
    field :user_id, :binary_id
    field :action, :string
    field :resource_type, :string
    field :resource_id, :binary_id
    field :metadata, :map, default: %{}

    field :created_at, :utc_datetime
  end

  @doc "Changeset for creating an audit log entry."
  def changeset(log, attrs) do
    log
    |> cast(attrs, @required_fields ++ @optional_fields)
    |> validate_required(@required_fields)
    |> validate_length(:action, max: 100)
    |> validate_length(:resource_type, max: 50)
  end
end
