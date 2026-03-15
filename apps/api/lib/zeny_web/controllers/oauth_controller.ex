defmodule ZenyWeb.OAuthController do
  use ZenyWeb, :controller

  @moduledoc """
  Handles OAuth2 callback requests from Google and Apple Sign-In.

  Routes:
    GET  /auth/:provider          — redirects to provider (handled by Ueberauth plug)
    GET  /auth/:provider/callback — handles provider callback (Google)
    POST /auth/:provider/callback — handles provider callback (Apple uses POST)
  """

  plug Ueberauth

  alias Zeny.Auth.OAuth

  @doc "Handles a successful OAuth callback from any provider."
  def callback(%{assigns: %{ueberauth_auth: auth}} = conn, _params) do
    device_info = extract_device_info(conn)

    case OAuth.authenticate(auth, device_info) do
      {:ok, tokens, _user} ->
        json(conn, %{
          data: %{
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token
          }
        })

      {:error, %Ecto.Changeset{} = changeset} ->
        errors = format_changeset_errors(changeset)

        conn
        |> put_status(:unprocessable_entity)
        |> json(%{errors: errors})

      {:error, reason} ->
        conn
        |> put_status(:unauthorized)
        |> json(%{errors: [%{message: format_error(reason)}]})
    end
  end

  # Handles OAuth failure (user denied access or provider error).
  def callback(%{assigns: %{ueberauth_failure: failure}} = conn, _params) do
    message =
      failure.errors
      |> List.first()
      |> case do
        nil -> "OAuth authentication failed"
        error -> error.message
      end

    conn
    |> put_status(:unauthorized)
    |> json(%{errors: [%{message: message}]})
  end

  # ---------------------------------------------------------------------------
  # Private
  # ---------------------------------------------------------------------------

  defp extract_device_info(conn) do
    user_agent = get_req_header(conn, "user-agent") |> List.first()
    ip = conn.remote_ip |> :inet.ntoa() |> to_string()

    %{
      ip_address: ip,
      user_agent: user_agent,
      device_type: detect_device_type(user_agent)
    }
  end

  defp detect_device_type(nil), do: "unknown"

  defp detect_device_type(ua) do
    cond do
      String.match?(ua, ~r/Mobile|Android|iPhone|iPad/i) -> "mobile"
      String.match?(ua, ~r/Tablet/i) -> "tablet"
      true -> "web"
    end
  end

  defp format_changeset_errors(changeset) do
    Ecto.Changeset.traverse_errors(changeset, fn {msg, opts} ->
      Enum.reduce(opts, msg, fn {key, value}, acc ->
        String.replace(acc, "%{#{key}}", to_string(value))
      end)
    end)
    |> Enum.map(fn {field, messages} ->
      %{field: field, message: Enum.join(messages, ", ")}
    end)
  end

  defp format_error(:unsupported_provider), do: "Unsupported OAuth provider"
  defp format_error(:invalid_credentials), do: "Authentication failed"
  defp format_error(reason) when is_atom(reason), do: to_string(reason)
  defp format_error(_), do: "Authentication failed"
end
