defmodule ZenyWeb.Schema.Queries.AuthQueries do
  @moduledoc """
  GraphQL query definitions for authentication-related data.

  `current_user` is exposed as `currentUser` for frontend API-client
  compatibility. The `me` alias lives in UserQueries.

  Requirements: 35.2
  """

  use Absinthe.Schema.Notation

  alias ZenyWeb.Resolvers.ProfileResolver

  object :auth_queries do
    @desc "Returns the currently authenticated user"
    field :current_user, :user do
      resolve &ProfileResolver.current_user/3
    end
  end
end
