defmodule Zeny.Accounts do
  @moduledoc "Context module for user account operations."

  import Ecto.Query

  alias Zeny.Accounts.Session
  alias Zeny.Accounts.User
  alias Zeny.Auth.PasswordReset
  alias Zeny.Auth.PhoneVerification
  alias Zeny.Auth.Tokens
  alias Zeny.Auth.TwoFactor
  alias Zeny.Repo

  @max_failed_attempts 5
  @lockout_minutes 15

  @doc "Registers a new user with the given attributes."
  def register_user(attrs) do
    %User{}
    |> User.registration_changeset(attrs)
    |> Repo.insert()
  end

  @doc "Gets a user by ID. Returns nil if not found."
  def get_user(id), do: Repo.get(User, id)

  @doc "Gets a user by email. Returns nil if not found."
  def get_user_by_email(email), do: Repo.get_by(User, email: email)

  @doc """
  Authenticates a user by email and password.

  Returns:
  - `{:ok, user}` — credentials valid, no 2FA required
  - `{:ok, :two_factor_required, user}` — credentials valid, TOTP code required next
  - `{:error, :account_locked}` — account is locked
  - `{:error, :invalid_credentials}` — wrong email or password (never reveals which)
  """
  def authenticate_user(email, password) do
    user = get_user_by_email(email)
    do_authenticate(user, password)
  end

  defp do_authenticate(nil, _password) do
    # Run bcrypt to prevent timing attacks even when user doesn't exist
    Bcrypt.no_user_verify()
    {:error, :invalid_credentials}
  end

  defp do_authenticate(%User{} = user, password) do
    cond do
      account_locked?(user) ->
        {:error, :account_locked}

      Bcrypt.verify_pass(password, user.password_hash) ->
        authenticated_user = reset_failed_attempts(user)

        if TwoFactor.enabled?(authenticated_user) do
          {:ok, :two_factor_required, authenticated_user}
        else
          {:ok, authenticated_user}
        end

      true ->
        increment_failed_attempts(user)
        {:error, :invalid_credentials}
    end
  end

  @doc "Returns true if the user account is currently locked."
  def account_locked?(%User{locked_until: nil}), do: false

  def account_locked?(%User{locked_until: locked_until}) do
    DateTime.compare(locked_until, DateTime.utc_now()) == :gt
  end

  @doc "Creates a session record for the given user with optional device info."
  def create_session(user_id, device_info \\ %{}) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)

    %Session{}
    |> Session.changeset(%{
      user_id: user_id,
      device_type: Map.get(device_info, :device_type),
      device_name: Map.get(device_info, :device_name),
      ip_address: Map.get(device_info, :ip_address),
      user_agent: Map.get(device_info, :user_agent),
      last_active_at: now,
      created_at: now
    })
    |> Repo.insert()
  end

  @doc "Lists active sessions for a user."
  def list_sessions(user_id) do
    Repo.all(from s in Session, where: s.user_id == ^user_id, order_by: [desc: s.last_active_at])
  end

  @doc "Deletes a session by ID for the given user."
  def delete_session(session_id, user_id) do
    case Repo.get_by(Session, id: session_id, user_id: user_id) do
      nil -> {:error, :not_found}
      session -> Repo.delete(session)
    end
  end

  @doc """
  Refreshes an access/refresh token pair given a valid refresh token.

  Verifies the token exists in the database and is not expired, issues a new
  token pair, invalidates the old refresh token, and updates `last_active_at`
  on the associated session (matched by user_id).

  Returns `{:ok, %{access_token: ..., refresh_token: ...}}` or
  `{:error, :invalid_token}`.
  """
  def refresh_tokens(refresh_token, device_info \\ %{}) do
    with {:ok, token_record} <- Tokens.verify_refresh_token(refresh_token),
         user when not is_nil(user) <- get_user(token_record.user_id),
         {:ok, _} <- Tokens.revoke_refresh_token(token_record),
         {:ok, tokens} <- Tokens.generate_token_pair(user, device_info) do
      touch_latest_session(user.id)
      {:ok, tokens}
    else
      {:error, _} -> {:error, :invalid_token}
      nil -> {:error, :invalid_token}
    end
  end

  @doc "Updates last_active_at on the most recently active session for a user."
  def touch_latest_session(user_id) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)

    from(s in Session,
      where: s.user_id == ^user_id,
      order_by: [desc: s.last_active_at],
      limit: 1
    )
    |> Repo.one()
    |> case do
      nil -> :ok
      session -> session |> Session.changeset(%{last_active_at: now}) |> Repo.update()
    end
  end

  # Private helpers

  defp increment_failed_attempts(%User{failed_login_attempts: attempts} = user) do
    new_attempts = attempts + 1

    updates =
      if new_attempts >= @max_failed_attempts do
        locked_until =
          DateTime.utc_now()
          |> DateTime.add(@lockout_minutes * 60, :second)
          |> DateTime.truncate(:second)

        %{failed_login_attempts: new_attempts, locked_until: locked_until}
      else
        %{failed_login_attempts: new_attempts}
      end

    user
    |> User.lockout_changeset(updates)
    |> Repo.update!()
  end

  defp reset_failed_attempts(%User{failed_login_attempts: 0, locked_until: nil} = user), do: user

  defp reset_failed_attempts(%User{} = user) do
    user
    |> User.lockout_changeset(%{failed_login_attempts: 0, locked_until: nil})
    |> Repo.update!()
  end

  # ---------------------------------------------------------------------------
  # Password reset (delegates to Zeny.Auth.PasswordReset)
  # ---------------------------------------------------------------------------

  @doc """
  Requests a password reset email for the given email address.

  Rate-limited to 3 requests per hour per email. Always returns `:ok` for
  unknown emails to prevent enumeration.

  Returns `:ok` or `{:error, :rate_limited}`.
  """
  defdelegate request_password_reset(email), to: PasswordReset, as: :request_reset

  @doc """
  Confirms a password reset with the given plain-text token and new password.

  Returns `{:ok, user}` or `{:error, reason}`.
  """
  defdelegate confirm_password_reset(token, new_password), to: PasswordReset, as: :confirm_reset

  # ---------------------------------------------------------------------------
  # Phone verification (delegates to Zeny.Auth.PhoneVerification)
  # ---------------------------------------------------------------------------

  @doc """
  Requests a phone verification OTP for the given phone number.

  Rate-limited to 3 requests per 5 minutes per phone.

  Returns `:ok` or `{:error, :rate_limited}`.
  """
  defdelegate request_phone_verification(phone), to: PhoneVerification, as: :request_verification

  @doc """
  Confirms a phone verification OTP for the given user.

  Returns `{:ok, user}` or `{:error, reason}`.
  """
  defdelegate confirm_phone_verification(user, code), to: PhoneVerification, as: :confirm_verification

  # ---------------------------------------------------------------------------
  # Two-Factor Authentication (delegates to Zeny.Auth.TwoFactor)
  # ---------------------------------------------------------------------------

  @doc """
  Initiates 2FA setup for the given user.

  Returns `{:ok, %{secret: ..., qr_code: ..., backup_codes: [...]}}` or `{:error, reason}`.
  """
  defdelegate setup_two_factor(user), to: TwoFactor, as: :setup

  @doc """
  Verifies a TOTP code to confirm 2FA setup and enables 2FA.

  Returns `{:ok, user}` or `{:error, reason}`.
  """
  defdelegate verify_and_enable_two_factor(user, totp_code), to: TwoFactor, as: :verify_and_enable

  @doc """
  Verifies a TOTP code or backup code during login.

  Returns `:ok` or `{:error, reason}`.
  """
  defdelegate verify_two_factor_code(user, code), to: TwoFactor, as: :verify_code

  @doc """
  Disables 2FA for the given user after verifying their current password.

  Returns `:ok` or `{:error, reason}`.
  """
  defdelegate disable_two_factor(user, current_password), to: TwoFactor, as: :disable
end
