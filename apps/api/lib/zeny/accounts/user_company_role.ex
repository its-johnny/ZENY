defmodule Zeny.Accounts.UserCompanyRole do
  use Ecto.Schema
  import Ecto.Changeset

  @moduledoc "Schema for company-scoped user roles."

  @valid_roles ~w(MANAGER COMPANY_ADMIN)

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "user_company_roles" do
    field :role, :string
    belongs_to :user, Zeny.Accounts.User
    belongs_to :company, Zeny.Companies.Company

    field :created_at, :utc_datetime
  end

  @doc "Changeset for creating or updating a company role assignment."
  def changeset(record, attrs) do
    record
    |> cast(attrs, [:user_id, :company_id, :role, :created_at])
    |> validate_required([:user_id, :company_id, :role])
    |> validate_inclusion(:role, @valid_roles)
    |> unique_constraint([:user_id, :company_id], name: :unique_user_company)
  end
end
