defmodule ZenyWeb.Schema.Queries.UserQueries do
  @moduledoc """
  GraphQL query definitions for user profile data.

  Requirements: 35.2
  """

  use Absinthe.Schema.Notation

  alias ZenyWeb.Resolvers.ProfileResolver

  object :user_queries do
    @desc "Returns the currently authenticated user"
    field :me, :user do
      resolve &ProfileResolver.current_user/3
    end

    @desc "Returns a user by ID (SUPERADMIN/SUPPORT can look up any user; others only themselves)"
    field :user, :user do
      arg :id, non_null(:id)
      resolve &ProfileResolver.get_user/3
    end

    @desc "Returns all active sessions for the authenticated user"
    field :my_sessions, non_null(list_of(non_null(:session))) do
      resolve &ProfileResolver.list_sessions/3
    end
  end
end
