defmodule ZenyWeb.Schema.Types.AuthTypes do
  @moduledoc """
  GraphQL type definitions for authentication: payloads, inputs, and enums.

  Requirements: 35.1, 35.2, 35.3
  """

  use Absinthe.Schema.Notation

  # ---------------------------------------------------------------------------
  # Scalar types
  # ---------------------------------------------------------------------------

  scalar :datetime, description: "ISO 8601 datetime string" do
    parse fn
      %Absinthe.Blueprint.Input.String{value: value} ->
        case DateTime.from_iso8601(value) do
          {:ok, dt, _offset} -> {:ok, dt}
          _ -> :error
        end

      _ ->
        :error
    end

    serialize fn
      %DateTime{} = dt -> DateTime.to_iso8601(dt)
      _ -> nil
    end
  end

  # ---------------------------------------------------------------------------
  # Enums
  # ---------------------------------------------------------------------------

  @desc "Global user role"
  enum :global_role do
    value :user, as: "USER"
    value :support, as: "SUPPORT"
    value :superadmin, as: "SUPERADMIN"
  end

  @desc "Company-scoped role"
  enum :company_role_type do
    value :manager, as: "MANAGER"
    value :company_admin, as: "COMPANY_ADMIN"
  end

  @desc "User interface language"
  enum :language do
    value :es, as: "ES"
    value :en, as: "EN"
  end

  @desc "User interface theme"
  enum :theme do
    value :dark, as: "dark"
    value :light, as: "light"
  end

  # ---------------------------------------------------------------------------
  # Object types
  # ---------------------------------------------------------------------------

  @desc "Notification preferences for a user"
  object :notification_preferences do
    field :email, non_null(:boolean) do
      resolve fn prefs, _, _ -> {:ok, Map.get(prefs, "email", true)} end
    end
    field :push, non_null(:boolean) do
      resolve fn prefs, _, _ -> {:ok, Map.get(prefs, "push", true)} end
    end
    field :sms, non_null(:boolean) do
      resolve fn prefs, _, _ -> {:ok, Map.get(prefs, "sms", false)} end
    end
    field :types, :notification_type_preferences do
      resolve fn prefs, _, _ -> {:ok, Map.get(prefs, "types")} end
    end
  end

  @desc "Per-type notification preferences"
  object :notification_type_preferences do
    field :account, non_null(:boolean) do
      resolve fn types, _, _ -> {:ok, Map.get(types, "account", true)} end
    end
    field :events, non_null(:boolean) do
      resolve fn types, _, _ -> {:ok, Map.get(types, "events", true)} end
    end
    field :marketing, non_null(:boolean) do
      resolve fn types, _, _ -> {:ok, Map.get(types, "marketing", false)} end
    end
  end

  @desc "A company role assignment for a user"
  object :company_role do
    field :company_id, non_null(:id)
    field :company, non_null(:company)
    field :role, non_null(:company_role_type)
    field :created_at, non_null(:datetime)
  end

  @desc "A ZENY user account"
  object :user do
    field :id, non_null(:id)
    field :email, non_null(:string)
    field :username, non_null(:string)
    field :phone, :string
    field :phone_verified, non_null(:boolean)
    field :avatar_url, :string
    field :language, non_null(:language)
    field :theme, non_null(:theme)
    field :notification_preferences, non_null(:notification_preferences)
    field :global_role, non_null(:global_role)
    field :company_roles, non_null(list_of(non_null(:company_role)))
    field :verified, non_null(:boolean)

    field :created_at, non_null(:datetime) do
      resolve fn user, _, _ ->
        {:ok, Map.get(user, :inserted_at) || Map.get(user, :created_at)}
      end
    end

    field :updated_at, non_null(:datetime)
  end

  @desc "An active user session (device login)"
  object :session do
    field :id, non_null(:id)
    field :device_type, :string
    field :device_name, :string
    field :ip_address, :string
    field :user_agent, :string
    field :last_active_at, non_null(:datetime)
    field :created_at, non_null(:datetime)
  end

  @desc "Authentication payload returned on successful login or registration"
  object :auth_payload do
    field :access_token, non_null(:string)
    field :refresh_token, non_null(:string)
    field :user, non_null(:user)
  end

  @desc "Payload returned on token refresh"
  object :refresh_token_payload do
    field :access_token, non_null(:string)
    field :refresh_token, non_null(:string)
    field :user, non_null(:user)
  end

  @desc "2FA setup payload with QR code and backup codes"
  object :two_factor_setup do
    field :secret, non_null(:string)
    field :qr_code, non_null(:string)
    field :backup_codes, non_null(list_of(non_null(:string)))
  end

  # ---------------------------------------------------------------------------
  # Input types
  # ---------------------------------------------------------------------------

  @desc "Input for user registration"
  input_object :register_input do
    field :email, non_null(:string)
    field :username, non_null(:string)
    field :password, non_null(:string)
    # Honeypot field — must remain empty for legitimate users.
    # Bots that auto-fill forms will populate this field, triggering a silent fake success.
    field :website, :string
  end

  @desc "Input for email/password login"
  input_object :login_input do
    field :email, non_null(:string)
    field :password, non_null(:string)
    @desc "TOTP code — required when 2FA is enabled"
    field :totp_code, :string
    @desc "Device information for session tracking"
    field :device_type, :string
    field :device_name, :string
  end

  @desc "Input for OAuth2 login (Google or Apple)"
  input_object :oauth_login_input do
    @desc "OAuth provider: google or apple"
    field :provider, non_null(:string)
    @desc "Authorization code from the OAuth provider"
    field :code, non_null(:string)
    field :device_type, :string
    field :device_name, :string
  end
end
