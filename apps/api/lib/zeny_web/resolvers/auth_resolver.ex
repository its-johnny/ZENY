defmodule ZenyWeb.Resolvers.AuthResolver do
  @moduledoc """
  GraphQL resolvers for authentication mutations.

  Handles registration, login, OAuth, token refresh, logout,
  password reset, 2FA, and phone verification flows.

  Requirements: 35.1, 35.2, 35.3
  """

  require Logger

  alias Zeny.Accounts
  alias Zeny.Auth.Tokens

  # ---------------------------------------------------------------------------
  # Registration
  # ---------------------------------------------------------------------------

  @doc "Registers a new user and returns an auth payload."
  def register(_parent, %{input: input}, _ctx) do
    # Honeypot check — Requirements 26.1, 26.2.
    # The `website` field is hidden from real users. If it is filled, the
    # request is almost certainly from a bot. Return a fake success response
    # without creating an account so the bot cannot distinguish success from
    # failure.
    website = Map.get(input, :website)

    if is_binary(website) and website != "" do
      Logger.debug("Honeypot triggered during registration (website field filled)")

      {:ok,
       %{
         access_token: "honeypot",
         refresh_token: "honeypot",
         user: %{
           id: Ecto.UUID.generate(),
           email: Map.get(input, :email, ""),
           username: Map.get(input, :username, ""),
           phone: nil,
           phone_verified: false,
           avatar_url: nil,
           language: "ES",
           theme: "dark",
           notification_preferences: %{
             email: true,
             push: true,
             sms: false,
             types: %{account: true, events: true, marketing: false}
           },
           global_role: "USER",
           company_roles: [],
           verified: false,
           created_at: DateTime.utc_now(),
           updated_at: DateTime.utc_now()
         }
       }}
    else
      device_info = build_device_info(input)

      with {:ok, user} <- Accounts.register_user(input),
           {:ok, tokens} <- Tokens.generate_token_pair(user, device_info),
           {:ok, _session} <- Accounts.create_session(user.id, device_info) do
        {:ok, build_auth_payload(tokens, user)}
      else
        {:error, %Ecto.Changeset{} = changeset} ->
          {:error, format_changeset_errors(changeset)}

        {:error, reason} ->
          {:error, format_error(reason)}
      end
    end
  end

  # ---------------------------------------------------------------------------
  # Login
  # ---------------------------------------------------------------------------

  @doc "Authenticates a user with email and password, handling 2FA if enabled."
  def login(_parent, %{input: input}, _ctx) do
    %{email: email, password: password} = input
    totp_code = Map.get(input, :totp_code)
    device_info = build_device_info(input)

    case Accounts.authenticate_user(email, password) do
      {:ok, user} -> issue_tokens(user, device_info)
      {:ok, :two_factor_required, user} -> handle_two_factor_login(user, totp_code, device_info)
      {:error, :account_locked} -> {:error, "account_locked"}
      {:error, :invalid_credentials} -> {:error, "invalid_credentials"}
    end
  end

  # ---------------------------------------------------------------------------
  # OAuth login
  # ---------------------------------------------------------------------------

  @doc "Authenticates or registers a user via OAuth2 (Google or Apple)."
  def login_with_oauth(_parent, %{input: input}, _ctx) do
    # The mobile/SPA OAuth code-exchange path is not yet implemented.
    # Redirect-based OAuth flows use the OAuthController (/auth/:provider/callback).
    # Return a clear error so clients know to use the redirect flow.
    {:error, format_error(exchange_oauth_code(input.provider, input.code))}
  end

  # ---------------------------------------------------------------------------
  # Token refresh
  # ---------------------------------------------------------------------------

  @doc "Issues a new access/refresh token pair from a valid refresh token."
  def refresh_token(_parent, %{refresh_token: token}, _ctx) do
    case Accounts.refresh_tokens(token) do
      {:ok, tokens} ->
        # Load the user from the new access token to include in the payload
        case Zeny.Auth.Tokens.verify_access_token(tokens.access_token) do
          {:ok, user, _claims} ->
            {:ok, Map.put(tokens, :user, enrich_user(user))}
          _ ->
            {:ok, Map.put(tokens, :user, nil)}
        end
      {:error, :invalid_token} -> {:error, "invalid_token"}
    end
  end

  # ---------------------------------------------------------------------------
  # Logout
  # ---------------------------------------------------------------------------

  @doc "Revokes all refresh tokens for the current user."
  def logout(_parent, _args, %{context: %{current_user: user}}) do
    Tokens.revoke_all_refresh_tokens(user.id)
    {:ok, true}
  end

  def logout(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  # ---------------------------------------------------------------------------
  # Password reset
  # ---------------------------------------------------------------------------

  @doc "Sends a password reset email. Always returns true to prevent enumeration."
  def request_password_reset(_parent, %{email: email}, _ctx) do
    case Accounts.request_password_reset(email) do
      :ok -> {:ok, true}
      {:error, :rate_limited} -> {:error, "rate_limited"}
    end
  end

  @doc "Resets the password using a valid reset token."
  def reset_password(_parent, %{token: token, new_password: new_password}, _ctx) do
    case Accounts.confirm_password_reset(token, new_password) do
      {:ok, _user} -> {:ok, true}
      {:error, reason} -> {:error, format_error(reason)}
    end
  end

  # ---------------------------------------------------------------------------
  # Two-Factor Authentication
  # ---------------------------------------------------------------------------

  @doc "Initiates 2FA setup for the authenticated user."
  def enable_two_factor(_parent, _args, %{context: %{current_user: user}}) do
    case Accounts.setup_two_factor(user) do
      {:ok, setup} -> {:ok, setup}
      {:error, :already_enabled} -> {:error, "two_factor_already_enabled"}
      {:error, reason} -> {:error, format_error(reason)}
    end
  end

  def enable_two_factor(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Verifies a TOTP code to confirm and activate 2FA."
  def verify_two_factor(_parent, %{totp_code: code}, %{context: %{current_user: user}}) do
    case Accounts.verify_and_enable_two_factor(user, code) do
      {:ok, _user} -> {:ok, true}
      {:error, :invalid_code} -> {:error, "invalid_totp_code"}
      {:error, :not_setup} -> {:error, "two_factor_not_setup"}
      {:error, :already_enabled} -> {:error, "two_factor_already_enabled"}
    end
  end

  def verify_two_factor(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Disables 2FA after verifying the user's current password."
  def disable_two_factor(_parent, %{current_password: password}, %{context: %{current_user: user}}) do
    case Accounts.disable_two_factor(user, password) do
      :ok -> {:ok, true}
      {:error, :not_enabled} -> {:error, "two_factor_not_enabled"}
      {:error, :invalid_password} -> {:error, "invalid_password"}
    end
  end

  def disable_two_factor(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  # ---------------------------------------------------------------------------
  # Phone verification
  # ---------------------------------------------------------------------------

  @doc "Sends a phone verification OTP to the given phone number."
  def send_phone_verification(_parent, %{phone: phone}, _ctx) do
    case Accounts.request_phone_verification(phone) do
      :ok -> {:ok, true}
      {:error, :rate_limited} -> {:error, "rate_limited"}
    end
  end

  @doc "Verifies a phone OTP for the authenticated user."
  def verify_phone(_parent, %{code: code}, %{context: %{current_user: user}}) do
    case Accounts.confirm_phone_verification(user, code) do
      {:ok, _user} -> {:ok, true}
      {:error, reason} -> {:error, format_error(reason)}
    end
  end

  def verify_phone(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp handle_two_factor_login(_user, nil, _device_info) do
    {:error, "two_factor_required"}
  end

  defp handle_two_factor_login(user, totp_code, device_info) do
    case Accounts.verify_two_factor_code(user, totp_code) do
      :ok -> issue_tokens(user, device_info)
      {:error, :invalid_code} -> {:error, "invalid_totp_code"}
      {:error, :not_enabled} -> issue_tokens(user, device_info)
    end
  end

  defp issue_tokens(user, device_info) do
    with {:ok, tokens} <- Tokens.generate_token_pair(user, device_info),
         {:ok, _session} <- Accounts.create_session(user.id, device_info) do
      {:ok, build_auth_payload(tokens, user)}
    else
      {:error, reason} -> {:error, format_error(reason)}
    end
  end

  defp build_auth_payload(%{access_token: access_token, refresh_token: refresh_token}, user) do
    %{
      access_token: access_token,
      refresh_token: refresh_token,
      user: enrich_user(user)
    }
  end

  defp enrich_user(user) do
    user = Zeny.Repo.preload(user, user_company_roles: :company)

    company_roles =
      Enum.map(user.user_company_roles, fn ucr ->
        %{company_id: ucr.company_id, company: ucr.company, role: ucr.role, created_at: ucr.created_at}
      end)

    user
    |> Map.put(:verified, not is_nil(user.verified_at))
    |> Map.put(:company_roles, company_roles)
  end

  defp build_device_info(input) do
    %{}
    |> maybe_put(:device_type, Map.get(input, :device_type))
    |> maybe_put(:device_name, Map.get(input, :device_name))
  end

  defp maybe_put(map, _key, nil), do: map
  defp maybe_put(map, key, value), do: Map.put(map, key, value)

  # Mobile/SPA OAuth flows use the redirect-based OAuthController (GET /auth/:provider/callback).
  # Direct code exchange from the GraphQL mutation is not supported — the mutation
  # returns an error directing the client to use the redirect flow instead.
  defp exchange_oauth_code(provider, _code) when provider in ["google", "apple"] do
    {:error, :use_oauth_redirect_flow}
  end

  defp exchange_oauth_code(_provider, _code), do: {:error, :unsupported_provider}

  defp format_changeset_errors(%Ecto.Changeset{} = changeset) do
    Ecto.Changeset.traverse_errors(changeset, fn {msg, opts} ->
      Enum.reduce(opts, msg, fn {key, value}, acc ->
        String.replace(acc, "%{#{key}}", to_string(value))
      end)
    end)
    |> Enum.map_join("; ", fn {field, messages} -> "#{field}: #{Enum.join(messages, ", ")}" end)
  end

  defp format_error(:invalid_token), do: "invalid_token"
  defp format_error(:expired_token), do: "expired_token"
  defp format_error(:already_used), do: "token_already_used"
  defp format_error(:invalid_password), do: "invalid_password"
  defp format_error(:no_pending_code), do: "no_pending_verification"
  defp format_error(:expired_code), do: "verification_code_expired"
  defp format_error(:invalid_code), do: "invalid_verification_code"
  defp format_error(:too_many_attempts), do: "too_many_attempts"
  defp format_error(:rate_limited), do: "rate_limited"
  defp format_error(:unsupported_provider), do: "unsupported_oauth_provider"
  defp format_error(:use_oauth_redirect_flow), do: "use_oauth_redirect_flow"
  defp format_error(:changeset_error), do: "validation_error"
  defp format_error(reason) when is_atom(reason), do: Atom.to_string(reason)
  defp format_error(reason) when is_binary(reason), do: reason
  defp format_error(_), do: "internal_error"
end
