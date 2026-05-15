defmodule ZenyWeb.UnsubscribeController do
  use ZenyWeb, :controller

  @moduledoc """
  Handles one-click email unsubscribe requests.

  GET /unsubscribe?token=<token>

  Sets `notification_preferences["email"]` to `false` for the user
  identified by the token.

  Requirements: 41.5, 41.6, 62.6
  """

  alias Zeny.Accounts.Unsubscribe

  def unsubscribe(conn, %{"token" => token}) do
    case Unsubscribe.unsubscribe(token) do
      {:ok, _user} ->
        conn
        |> put_status(:ok)
        |> json(%{
          status: "success",
          message: Gettext.dgettext(ZenyWeb.Gettext, "notifications", "unsubscribe_success")
        })

      {:error, :invalid_token} ->
        conn
        |> put_status(:not_found)
        |> json(%{
          status: "error",
          message: Gettext.dgettext(ZenyWeb.Gettext, "notifications", "unsubscribe_invalid_token")
        })
    end
  end

  def unsubscribe(conn, _params) do
    conn
    |> put_status(:bad_request)
    |> json(%{
      status: "error",
      message: Gettext.dgettext(ZenyWeb.Gettext, "notifications", "unsubscribe_missing_token")
    })
  end
end
