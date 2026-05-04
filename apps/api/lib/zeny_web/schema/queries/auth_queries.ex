defmodule ZenyWeb.Schema.Queries.AuthQueries do
  @moduledoc """
  GraphQL query definitions for authentication-related data.

  The `current_user` / `me` queries live in UserQueries (ProfileResolver).
  This module is kept for future auth-specific queries (e.g. active sessions).

  Requirements: 35.2
  """

  use Absinthe.Schema.Notation

  object :auth_queries do
    @desc "Returns the currently authenticated user, or null if not authenticated"
    field :current_user, :user do
      resolve fn _parent, _args, ctx ->
        case ctx do
          %{context: %{current_user: user}} ->
            user = Zeny.Repo.preload(user, user_company_roles: :company)

            company_roles =
              Enum.map(user.user_company_roles, fn ucr ->
                %{company_id: ucr.company_id, company: ucr.company, role: ucr.role, created_at: ucr.created_at}
              end)

            enriched =
              user
              |> Map.put(:verified, not is_nil(user.verified_at))
              |> Map.put(:company_roles, company_roles)

            {:ok, enriched}

          _ ->
            {:ok, nil}
        end
      end
    end
  end
end
