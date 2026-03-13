defmodule ZenyWeb.Schema do
  use Absinthe.Schema

  @moduledoc """
  GraphQL schema definition for ZENY API.
  This is the main entry point for all GraphQL queries and mutations.
  """

  # Import types, queries, and mutations
  # import_types ZenyWeb.Schema.Types
  # import_types ZenyWeb.Schema.Queries
  # import_types ZenyWeb.Schema.Mutations

  query do
    @desc "Health check query"
    field :health, :string do
      resolve fn _, _ ->
        {:ok, "API is running"}
      end
    end
  end

  mutation do
    @desc "Placeholder mutation"
    field :placeholder, :string do
      resolve fn _, _ ->
        {:ok, "Mutations will be implemented in Phase 2"}
      end
    end
  end

  # Subscription support (for future real-time features)
  # subscription do
  # end
end
