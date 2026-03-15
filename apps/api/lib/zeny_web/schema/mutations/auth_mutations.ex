defmodule ZenyWeb.Schema.Mutations.AuthMutations do
  @moduledoc """
  GraphQL mutation definitions for authentication flows.

  Covers: register, login, loginWithOAuth, refreshToken, logout,
  requestPasswordReset, resetPassword, enable2FA, verify2FA, disable2FA,
  sendPhoneVerification, verifyPhone.

  Requirements: 35.1, 35.2, 35.3
  """

  use Absinthe.Schema.Notation

  alias ZenyWeb.Resolvers.AuthResolver

  object :auth_mutations do
    # -------------------------------------------------------------------------
    # Registration & Login
    # -------------------------------------------------------------------------

    @desc "Register a new user account"
    field :register, non_null(:auth_payload) do
      arg :input, non_null(:register_input)
      resolve &AuthResolver.register/3
    end

    @desc "Log in with email and password (supports 2FA via totp_code)"
    field :login, non_null(:auth_payload) do
      arg :input, non_null(:login_input)
      resolve &AuthResolver.login/3
    end

    @desc "Log in or register via OAuth2 (Google or Apple)"
    field :login_with_oauth, non_null(:auth_payload) do
      arg :input, non_null(:oauth_login_input)
      resolve &AuthResolver.login_with_oauth/3
    end

    # -------------------------------------------------------------------------
    # Token management
    # -------------------------------------------------------------------------

    @desc "Exchange a valid refresh token for a new access/refresh token pair"
    field :refresh_token, non_null(:refresh_token_payload) do
      arg :refresh_token, non_null(:string)
      resolve &AuthResolver.refresh_token/3
    end

    @desc "Log out and revoke all refresh tokens for the current user"
    field :logout, non_null(:boolean) do
      resolve &AuthResolver.logout/3
    end

    # -------------------------------------------------------------------------
    # Password reset
    # -------------------------------------------------------------------------

    @desc "Request a password reset email (rate-limited, always returns true)"
    field :request_password_reset, non_null(:boolean) do
      arg :email, non_null(:string)
      resolve &AuthResolver.request_password_reset/3
    end

    @desc "Reset password using a valid reset token"
    field :reset_password, non_null(:boolean) do
      arg :token, non_null(:string)
      arg :new_password, non_null(:string)
      resolve &AuthResolver.reset_password/3
    end

    # -------------------------------------------------------------------------
    # Two-Factor Authentication
    # -------------------------------------------------------------------------

    @desc "Initiate 2FA setup — returns QR code and backup codes (requires auth)"
    field :enable_two_factor, non_null(:two_factor_setup) do
      resolve &AuthResolver.enable_two_factor/3
    end

    @desc "Verify a TOTP code to activate 2FA (requires auth)"
    field :verify_two_factor, non_null(:boolean) do
      arg :totp_code, non_null(:string)
      resolve &AuthResolver.verify_two_factor/3
    end

    @desc "Disable 2FA after confirming current password (requires auth)"
    field :disable_two_factor, non_null(:boolean) do
      arg :current_password, non_null(:string)
      resolve &AuthResolver.disable_two_factor/3
    end

    # -------------------------------------------------------------------------
    # Phone verification
    # -------------------------------------------------------------------------

    @desc "Send a phone verification OTP to the given phone number"
    field :send_phone_verification, non_null(:boolean) do
      arg :phone, non_null(:string)
      resolve &AuthResolver.send_phone_verification/3
    end

    @desc "Verify a phone OTP for the authenticated user"
    field :verify_phone, non_null(:boolean) do
      arg :code, non_null(:string)
      resolve &AuthResolver.verify_phone/3
    end
  end
end
