defmodule ZenyWeb.Schema.Queries.AdminQueries do
  @moduledoc """
  GraphQL query definitions for backoffice admin operations.

  Restricted to SUPERADMIN and SUPPORT roles.
  """

  use Absinthe.Schema.Notation

  alias ZenyWeb.Middleware.RequireRole
  alias ZenyWeb.Resolvers.AdminResolver

  object :admin_queries do
    @desc "Returns platform-wide statistics. Requires SUPPORT or SUPERADMIN role."
    field :platform_stats, non_null(:platform_stats) do
      middleware RequireRole, "SUPPORT"
      resolve &AdminResolver.platform_stats/3
    end
  end
end
