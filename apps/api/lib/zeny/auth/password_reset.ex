defmodule Zeny.Auth.PasswordReset do
  @moduledoc """
  Handles the password reset flow: request, confirmation, and rate limiting.

  Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6
  """

  alias Zeny.Accounts
  alias Zeny.Accounts.User
  alias Zeny.Auth.PasswordResetToken
  alias Zeny.Auth.Tokens
  alias Zeny.Repo
  alias Zeny.Workers.SendPasswordResetEmail

  @token_expiry_hours 1
  @rate_limit_key_prefix "password_reset:"
  # 3 requests per hour per email (Requirement 4.6)
  @rate_limit_max 3
  @rate_limit_window_ms 60 * 60 * 1_000

  # ---------------------------------------------------------------------------
  # Request
  # ---------------------------------------------------------------------------

  @doc """
  Initiates a password reset for the given email address.

  - Rate-limited to #{@rate_limit_max} requests per hour per email.
  - Generates a secure random token, stores its SHA-256 hash in the DB.
  - Enqueues an Oban job to send the reset email.
  - Always returns `:ok` to avoid leaking whether the email exists.

  Returns `:ok` or `{:error, :rate_limited}`.
  """
  @spec request_reset(String.t()) :: :ok | {:error, :rate_limited}
  def request_reset(email) do
    normalized = String.downcase(String.trim(email))

    case check_rate_limit(normalized) do
      :ok ->
        do_request_reset(normalized)
        :ok

      :error ->
        {:error, :rate_limited}
    end
  end

  # ---------------------------------------------------------------------------
  # Confirmation
  # ---------------------------------------------------------------------------

  @doc """
  Confirms a password reset using the provided plain-text token and new password.

  - Verifies the token exists, is not expired, and has not been used.
  - Updates the user's password hash.
  - Marks the token as used.
  - Revokes all existing refresh tokens for the user (Requirement 4.5).

  Returns `{:ok, user}` or `{:error, reason}` where reason is one of:
  `:invalid_token`, `:expired_token`, `:already_used`, `:invalid_password`.
  """
  @spec confirm_reset(String.t(), String.t()) ::
          {:ok, User.t()}
          | {:error, :invalid_token | :expired_token | :already_used | :invalid_password}
  def confirm_reset(plain_token, new_password) do
    token_hash = hash_token(plain_token)

    with {:ok, record} <- find_token(token_hash),
         :ok <- check_not_expired(record),
         :ok <- check_not_used(record),
         user when not is_nil(user) <- Accounts.get_user(record.user_id),
         {:ok, updated_user} <- update_password(user, new_password) do
      mark_token_used(record)
      Tokens.revoke_all_refresh_tokens(updated_user.id)
      Zeny.Audit.log(updated_user.id, "password_reset", "user", updated_user.id)
      {:ok, updated_user}
    end
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp do_request_reset(email) do
    # Silently no-op when user doesn't exist — prevents email enumeration.
    case Accounts.get_user_by_email(email) do
      nil ->
        :ok

      user ->
        plain_token = generate_token()
        store_reset_token(user.id, plain_token)
        enqueue_email(email, plain_token, user.id)
    end
  end

  defp store_reset_token(user_id, plain_token) do
    expires_at =
      DateTime.utc_now()
      |> DateTime.add(@token_expiry_hours * 3600, :second)
      |> DateTime.truncate(:second)

    created_at = DateTime.utc_now() |> DateTime.truncate(:second)

    %PasswordResetToken{}
    |> PasswordResetToken.changeset(%{
      user_id: user_id,
      token_hash: hash_token(plain_token),
      expires_at: expires_at,
      created_at: created_at
    })
    |> Repo.insert!()
  end

  defp enqueue_email(email, plain_token, user_id) do
    %{email: email, reset_token: plain_token, user_id: user_id}
    |> SendPasswordResetEmail.new()
    |> Oban.insert!()
  end

  defp find_token(token_hash) do
    case Repo.get_by(PasswordResetToken, token_hash: token_hash) do
      nil -> {:error, :invalid_token}
      record -> {:ok, record}
    end
  end

  defp check_not_expired(%PasswordResetToken{expires_at: expires_at}) do
    if DateTime.compare(expires_at, DateTime.utc_now()) == :gt,
      do: :ok,
      else: {:error, :expired_token}
  end

  defp check_not_used(%PasswordResetToken{used_at: nil}), do: :ok
  defp check_not_used(%PasswordResetToken{}), do: {:error, :already_used}

  defp update_password(%User{} = user, new_password) do
    user
    |> User.password_changeset(%{password: new_password})
    |> Repo.update()
    |> case do
      {:ok, updated} -> {:ok, updated}
      {:error, _changeset} -> {:error, :invalid_password}
    end
  end

  defp mark_token_used(%PasswordResetToken{} = record) do
    record
    |> PasswordResetToken.changeset(%{used_at: DateTime.utc_now() |> DateTime.truncate(:second)})
    |> Repo.update!()
  end

  defp generate_token do
    :crypto.strong_rand_bytes(32) |> Base.url_encode64(padding: false)
  end

  defp hash_token(token) do
    :crypto.hash(:sha256, token) |> Base.encode16(case: :lower)
  end

  defp check_rate_limit(email) do
    key = @rate_limit_key_prefix <> email

    case Zeny.RateLimiter.hit(key, @rate_limit_window_ms, @rate_limit_max) do
      {:allow, _count} -> :ok
      {:deny, _limit} -> :error
    end
  end
end
