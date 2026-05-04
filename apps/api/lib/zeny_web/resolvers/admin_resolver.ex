defmodule ZenyWeb.Resolvers.AdminResolver do
  @moduledoc "GraphQL resolvers for backoffice admin operations."

  alias Zeny.Accounts

  @doc "Updates a user's global role. Requires SUPERADMIN (enforced by middleware)."
  @spec update_global_role(any(), map(), map()) :: {:ok, map()} | {:error, String.t()}
  def update_global_role(_parent, %{user_id: user_id, role: role}, %{
        context: %{current_user: actor}
      }) do
    case Accounts.get_user(user_id) do
      nil -> {:error, "not_found"}
      user -> Accounts.update_global_role(user, role, actor.id)
    end
  end

  def update_global_role(_parent, _args, _ctx), do: {:error, "unauthenticated"}
end
