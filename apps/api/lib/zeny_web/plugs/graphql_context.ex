defmodule ZenyWeb.Plugs.GraphQLContext do
  @moduledoc """
  Plug that reads the Bearer token from the Authorization header,
  verifies it, and injects `current_user` into the Absinthe context.

  If no token is present or the token is invalid, the request proceeds
  without a `current_user` — resolvers that require auth will return
  an appropriate error via the RequireRole middleware or explicit checks.
  """

  @behaviour Plug

  import Plug.Conn
  require Logger

  alias Zeny.Auth.Tokens

  @impl Plug
  def init(opts), do: opts

  @impl Plug
  def call(conn, _opts) do
    context = build_context(conn)

    # Inject user_id (and primary company_id if available) into Logger metadata
    # so every log line emitted during this request includes them automatically.
    # This is picked up by Zeny.LogFormatter for structured log correlation.
    # Requirements: 53.1, 53.3
    if user = Map.get(context, :current_user) do
      company_id =
        case user.user_company_roles do
          %Ecto.Association.NotLoaded{} ->
            nil

          [%{company_id: cid} | _] ->
            cid

          _ ->
            nil
        end

      metadata = [user_id: user.id]
      metadata = if company_id, do: [{:company_id, company_id} | metadata], else: metadata
      Logger.metadata(metadata)
    end

    Absinthe.Plug.put_options(conn, context: context)
  end

  defp build_context(conn) do
    case get_bearer_token(conn) do
      nil ->
        %{}

      token ->
        case Tokens.verify_access_token(token) do
          {:ok, user, _claims} -> %{current_user: user}
          {:error, _} -> %{}
        end
    end
  end

  defp get_bearer_token(conn) do
    case get_req_header(conn, "authorization") do
      ["Bearer " <> token] -> token
      ["bearer " <> token] -> token
      _ -> nil
    end
  end
end
