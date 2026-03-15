defmodule ZenyWeb.Middleware.RequirePermission do
  @moduledoc """
  Absinthe middleware that enforces a minimum company-scoped role on a resolver.

  The company_id must be present in the resolver arguments as `company_id`.

  ## Usage

      field :update_event, :event do
        middleware ZenyWeb.Middleware.RequirePermission, "MANAGER"
        resolve &EventResolver.update_event/3
      end

  Requirements: 7.6, 7.7
  """

  @behaviour Absinthe.Middleware

  alias Zeny.Authorization

  @impl Absinthe.Middleware
  def call(
        %Absinthe.Resolution{
          context: %{current_user: user},
          arguments: %{company_id: company_id}
        } = resolution,
        required_role
      )
      when not is_nil(user) do
    if Authorization.has_permission?(user, company_id, required_role) do
      resolution
    else
      resolution
      |> Absinthe.Resolution.put_result({:error, "unauthorized"})
    end
  end

  def call(%Absinthe.Resolution{context: %{current_user: user}} = resolution, _required_role)
      when not is_nil(user) do
    # No company_id in args — deny by default
    resolution
    |> Absinthe.Resolution.put_result({:error, "unauthorized"})
  end

  def call(resolution, _required_role) do
    resolution
    |> Absinthe.Resolution.put_result({:error, "unauthenticated"})
  end
end
