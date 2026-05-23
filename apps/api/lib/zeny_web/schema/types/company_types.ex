defmodule ZenyWeb.Schema.Types.CompanyTypes do
  @moduledoc """
  GraphQL type definitions for company management.

  Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 35.1
  """

  use Absinthe.Schema.Notation

  alias Zeny.Authorization

  scalar :json, description: "Arbitrary JSON value" do
    parse fn
      %Absinthe.Blueprint.Input.String{value: value} ->
        Jason.decode(value)

      %Absinthe.Blueprint.Input.Object{fields: fields} ->
        map =
          Enum.into(fields, %{}, fn %{name: name, input_value: %{value: val}} ->
            {name, val}
          end)

        {:ok, map}

      _ ->
        :error
    end

    serialize &Jason.encode!/1
  end

  @desc "A company role assignment linking a user to a company"
  object :company_role_assignment do
    field :id, non_null(:id)
    field :company, non_null(:company)
    field :role, non_null(:company_role_type)
    field :created_at, non_null(:datetime)
  end

  @desc "Payload returned after accepting a manager invitation"
  object :accept_invitation_payload do
    field :company, non_null(:company)
    field :role, non_null(:company_role_type)
  end

  @desc "Input for inviting a manager to a company"
  input_object :invite_manager_input do
    @desc "Company to invite the manager to"
    field :company_id, non_null(:id)
    @desc "Email address of the person to invite"
    field :email, non_null(:string)
    @desc "Role to assign: MANAGER or COMPANY_ADMIN"
    field :role, :company_role_type
  end

  @desc "A ZENY company (tenant)"
  object :company do
    field :id, non_null(:id)
    field :name, non_null(:string)
    field :description, :string
    field :logo_url, :string
    field :contact_email, non_null(:string)
    field :website, :string
    field :settings, :json
    field :created_at, non_null(:datetime) do
      resolve fn company, _, _ ->
        {:ok, Map.get(company, :inserted_at) || Map.get(company, :created_at)}
      end
    end
    field :updated_at, non_null(:datetime)

    @desc "List of managers (role assignments) for this company. Requires membership."
    field :managers, non_null(list_of(non_null(:company_manager))) do
      resolve fn company, _args, %{context: context} ->
        case context do
          %{current_user: user} ->
            if Authorization.has_permission?(user, company.id, "MANAGER") do
              {:ok, Zeny.Companies.list_company_managers(company.id)}
            else
              {:error, "unauthorized"}
            end

          _ ->
            {:error, "unauthenticated"}
        end
      end
    end
  end

  @desc "A manager role assignment within a company"
  object :company_manager do
    field :id, non_null(:id)
    field :role, non_null(:company_role_type)
    field :created_at, non_null(:datetime)

    @desc "The user who holds this role"
    field :user, non_null(:user) do
      resolve fn
        %{user: %Zeny.Accounts.User{} = user}, _args, _ctx ->
          {:ok, user}

        role_assignment, _args, _ctx ->
          {:ok, Zeny.Repo.preload(role_assignment, :user).user}
      end
    end
  end

  @desc "Payload returned after company creation"
  object :create_company_payload do
    field :company, non_null(:company)
    field :role, non_null(:string)
  end

  @desc "Input for creating a new company"
  input_object :create_company_input do
    @desc "Company display name (required)"
    field :name, non_null(:string)
    @desc "Short description of the company"
    field :description, :string
    @desc "Primary contact email (required)"
    field :contact_email, non_null(:string)
    @desc "Company website URL"
    field :website, :string
    @desc "Company-level settings (arbitrary JSON)"
    field :settings, :json
  end

  @desc "Input for updating an existing company"
  input_object :update_company_input do
    field :name, :string
    field :description, :string
    field :contact_email, :string
    field :website, :string
    field :settings, :json
  end
end
