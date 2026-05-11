defmodule ZenyWeb.Schema.Queries.CompanyQueries do
  @moduledoc """
  GraphQL query definitions for company management.

  Requirements: 35.2
  """

  use Absinthe.Schema.Notation

  alias ZenyWeb.Middleware.RequireRole
  alias ZenyWeb.Resolvers.CompanyResolver

  object :company_queries do
    @desc "Get a company by ID"
    field :company, :company do
      arg :id, non_null(:id)
      resolve &CompanyResolver.get_company/3
    end

    @desc "List all companies the authenticated user belongs to"
    field :my_companies, non_null(list_of(non_null(:company))) do
      resolve &CompanyResolver.my_companies/3
    end

    @desc """
    Returns the authenticated user's primary company (first by creation date).
    Includes the full manager list. Used by the mobile-manager app.
    """
    field :my_company, :company do
      resolve &CompanyResolver.my_company/3
    end

    @desc "Returns a paginated list of all companies. Requires SUPERADMIN or SUPPORT role."
    field :companies, non_null(:company_connection) do
      arg :search, :string
      arg :first, :integer
      arg :after, :string

      middleware RequireRole, "SUPPORT"
      resolve &CompanyResolver.list_companies/3
    end
  end
end
