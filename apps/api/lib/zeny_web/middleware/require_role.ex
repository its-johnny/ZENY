defmodule ZenyWeb.Middleware.RequireRole do
  @moduledoc """
  Absinthe middleware that enforces a minimum global role on a resolver.

  ## Usage

      field :admin_only, :string do
        middleware ZenyWeb.Middleware.RequireRole, "SUPERADMIN"
        resolve &MyResolver.admin_only/3
      end

  The middleware reads `context.current_user` (a `%Zeny.Accounts.User{}`).
  If the user is missing or does not meet the required role, resolution is
  halted and an `:unauthorized` error is returned.

  Requirements: 7.6, 7.7
  """

  @behaviour Absinthe.Middleware

  alias Zeny.Authorization

  @impl Absinthe.Middleware
  def call(%Absinthe.Resolution{context: %{current_user: user}} = resolution, required_role)
      when not is_nil(user) do
    if Authorization.has_role?(user, required_role) do
      resolution
    else
      resolution
      |> Absinthe.Resolution.put_result({:error, "unauthorized"})
    end
  end

  def call(resolution, _required_role) do
    resolution
    |> Absinthe.Resolution.put_result({:error, "unauthenticated"})
  end
end
