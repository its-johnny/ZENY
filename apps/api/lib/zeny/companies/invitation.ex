defmodule Zeny.Companies.Invitation do
  use Ecto.Schema
  import Ecto.Changeset

  @moduledoc """
  Ecto schema and changesets for the invitations table.

  An invitation links a company to an email address with a role assignment.
  The token is stored as a bcrypt hash — the plain-text token is only ever
  returned to the caller at creation time and sent via email.

  Requirements: 11.1, 11.2, 11.3, 11.4, 11.5
  """

  @valid_roles ~w(MANAGER COMPANY_ADMIN)

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "invitations" do
    field :email, :string
    field :role, :string
    field :token_hash, :string
    field :expires_at, :utc_datetime
    field :accepted_at, :utc_datetime
    field :created_at, :utc_datetime

    belongs_to :company, Zeny.Companies.Company
    belongs_to :invited_by, Zeny.Accounts.User, foreign_key: :invited_by_id
  end

  @doc "Changeset for creating a new invitation."
  def creation_changeset(invitation, attrs) do
    invitation
    |> cast(attrs, [:company_id, :email, :role, :token_hash, :invited_by_id, :expires_at, :created_at])
    |> validate_required([:company_id, :email, :role, :token_hash, :invited_by_id, :expires_at])
    |> validate_format(:email, ~r/^[^\s]+@[^\s]+\.[^\s]+$/, message: "must be a valid email address")
    |> validate_inclusion(:role, @valid_roles)
    |> unique_constraint(:token_hash)
  end

  @doc "Changeset for marking an invitation as accepted."
  def accept_changeset(invitation, attrs) do
    cast(invitation, attrs, [:accepted_at])
  end
end
