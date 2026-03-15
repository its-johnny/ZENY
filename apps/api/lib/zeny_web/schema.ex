defmodule ZenyWeb.Schema do
  use Absinthe.Schema

  @moduledoc """
  GraphQL schema definition for ZENY API.
  This is the main entry point for all GraphQL queries and mutations.
  """

  import_types ZenyWeb.Schema.Types.AuthTypes
  import_types ZenyWeb.Schema.Types.UserTypes
  import_types ZenyWeb.Schema.Types.CompanyTypes
  import_types ZenyWeb.Schema.Queries.AuthQueries
  import_types ZenyWeb.Schema.Queries.UserQueries
  import_types ZenyWeb.Schema.Queries.CompanyQueries
  import_types ZenyWeb.Schema.Mutations.AuthMutations
  import_types ZenyWeb.Schema.Mutations.UserMutations
  import_types ZenyWeb.Schema.Mutations.CompanyMutations

  query do
    @desc "Health check query"
    field :health, :string do
      resolve fn _, _ ->
        {:ok, "API is running"}
      end
    end

    import_fields :user_queries
    import_fields :company_queries
  end

  mutation do
    import_fields :auth_mutations
    import_fields :user_mutations
    import_fields :company_mutations
  end

  # Subscription support (for future real-time features)
  # subscription do
  # end
end
