defmodule Zeny.Auth.TwoFactor do
  @moduledoc """
  Handles Two-Factor Authentication (2FA) using TOTP (Time-based One-Time Passwords).

  Flow:
  1. `setup/1` — generates a TOTP secret, QR code, and 10 backup codes.
     Stores the encrypted secret in the DB with enabled=false.
  2. `verify_and_enable/2` — verifies a TOTP code to confirm setup, sets enabled=true.
  3. `verify_code/2` — verifies a TOTP code or backup code during login.
  4. `disable/2` — requires password confirmation, deletes the 2FA record.

  Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6
  """

  import Ecto.Query

  alias Zeny.Accounts.User
  alias Zeny.Auth.TwoFactorAuth
  alias Zeny.Repo

  @backup_code_count 10
  # TOTP issuer label shown in authenticator apps
  @issuer "ZENY"

  # ---------------------------------------------------------------------------
  # Setup (Requirement 5.1, 5.2, 5.6)
  # ---------------------------------------------------------------------------

  @doc """
  Initiates 2FA setup for the given user.

  - Generates a TOTP secret using NimbleTOTP.
  - Encrypts the secret before storing.
  - Generates a QR code SVG for authenticator apps.
  - Generates 10 backup codes.
  - Stores the record with enabled=false.

  Returns `{:ok, %{secret: base32_string, qr_code: svg_string, backup_codes: [...]}}` or
  `{:error, :already_enabled | :changeset_error}`.
  """
  @spec setup(User.t()) ::
          {:ok, %{secret: String.t(), qr_code: String.t(), backup_codes: [String.t()]}}
          | {:error, :already_enabled | :changeset_error}
  def setup(%User{} = user) do
    case get_record(user.id) do
      %TwoFactorAuth{enabled: true} ->
        {:error, :already_enabled}

      existing ->
        do_setup(user, existing)
    end
  end

  # ---------------------------------------------------------------------------
  # Verify and enable (Requirement 5.3)
  # ---------------------------------------------------------------------------

  @doc """
  Verifies a TOTP code to confirm 2FA setup and enables 2FA for the user.

  Returns `{:ok, user}` or `{:error, :not_setup | :invalid_code | :already_enabled}`.
  """
  @spec verify_and_enable(User.t(), String.t()) ::
          {:ok, User.t()} | {:error, :not_setup | :invalid_code | :already_enabled}
  def verify_and_enable(%User{} = user, totp_code) do
    case get_record(user.id) do
      nil ->
        {:error, :not_setup}

      %TwoFactorAuth{enabled: true} ->
        {:error, :already_enabled}

      %TwoFactorAuth{} = record ->
        secret = decrypt_secret(record.secret_encrypted)

        if NimbleTOTP.valid?(secret, totp_code) do
          enable_record(record)
          Zeny.Audit.log(user.id, "two_factor_enabled", "user", user.id)
          {:ok, user}
        else
          {:error, :invalid_code}
        end
    end
  end

  # ---------------------------------------------------------------------------
  # Verify code during login (Requirement 5.3, 5.4)
  # ---------------------------------------------------------------------------

  @doc """
  Verifies a TOTP code or backup code for a user during login.

  Accepts either a 6-digit TOTP code or one of the stored backup codes.
  Backup codes are single-use — they are removed after successful use.

  Returns `:ok` or `{:error, :not_enabled | :invalid_code}`.
  """
  @spec verify_code(User.t(), String.t()) :: :ok | {:error, :not_enabled | :invalid_code}
  def verify_code(%User{} = user, code) do
    case get_enabled_record(user.id) do
      nil ->
        {:error, :not_enabled}

      %TwoFactorAuth{} = record ->
        secret = decrypt_secret(record.secret_encrypted)

        cond do
          NimbleTOTP.valid?(secret, code) ->
            :ok

          try_backup_code(record, code) ->
            :ok

          true ->
            {:error, :invalid_code}
        end
    end
  end

  # ---------------------------------------------------------------------------
  # Disable (Requirement 5.5)
  # ---------------------------------------------------------------------------

  @doc """
  Disables 2FA for the given user after verifying their current password.

  Returns `:ok` or `{:error, :not_enabled | :invalid_password}`.
  """
  @spec disable(User.t(), String.t()) :: :ok | {:error, :not_enabled | :invalid_password}
  def disable(%User{} = user, current_password) do
    case get_enabled_record(user.id) do
      nil ->
        {:error, :not_enabled}

      %TwoFactorAuth{} = record ->
        if Bcrypt.verify_pass(current_password, user.password_hash) do
          Repo.delete!(record)
          Zeny.Audit.log(user.id, "two_factor_disabled", "user", user.id)
          :ok
        else
          {:error, :invalid_password}
        end
    end
  end

  # ---------------------------------------------------------------------------
  # Query helpers
  # ---------------------------------------------------------------------------

  @doc "Returns true if 2FA is enabled for the given user."
  @spec enabled?(User.t()) :: boolean()
  def enabled?(%User{id: user_id}) do
    Repo.exists?(from t in TwoFactorAuth, where: t.user_id == ^user_id and t.enabled == true)
  end

  @doc "Returns the enabled 2FA record for a user, or nil."
  @spec get_enabled_record(binary()) :: TwoFactorAuth.t() | nil
  def get_enabled_record(user_id) do
    Repo.one(from t in TwoFactorAuth, where: t.user_id == ^user_id and t.enabled == true)
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp get_record(user_id) do
    Repo.one(from t in TwoFactorAuth, where: t.user_id == ^user_id)
  end

  defp do_setup(%User{} = user, existing_record) do
    secret = NimbleTOTP.secret()
    backup_codes = generate_backup_codes()
    qr_code = build_qr_code(secret, user.email)

    now = DateTime.utc_now() |> DateTime.truncate(:second)

    attrs = %{
      user_id: user.id,
      secret_encrypted: encrypt_secret(secret),
      backup_codes_encrypted: Enum.map(backup_codes, &hash_backup_code/1),
      enabled: false,
      created_at: now,
      updated_at: now
    }

    result =
      case existing_record do
        nil ->
          %TwoFactorAuth{}
          |> TwoFactorAuth.changeset(attrs)
          |> Repo.insert()

        record ->
          record
          |> TwoFactorAuth.changeset(attrs)
          |> Repo.update()
      end

    case result do
      {:ok, _record} ->
        {:ok,
         %{
           secret: Base.encode32(secret, padding: false),
           qr_code: qr_code,
           backup_codes: backup_codes
         }}

      {:error, _changeset} ->
        {:error, :changeset_error}
    end
  end

  defp enable_record(%TwoFactorAuth{} = record) do
    record
    |> TwoFactorAuth.changeset(%{
      enabled: true,
      updated_at: DateTime.utc_now() |> DateTime.truncate(:second)
    })
    |> Repo.update!()
  end

  defp try_backup_code(%TwoFactorAuth{backup_codes_encrypted: codes} = record, code) do
    code_hash = hash_backup_code(code)

    if code_hash in codes do
      remaining = Enum.reject(codes, &(&1 == code_hash))

      record
      |> TwoFactorAuth.changeset(%{
        backup_codes_encrypted: remaining,
        updated_at: DateTime.utc_now() |> DateTime.truncate(:second)
      })
      |> Repo.update!()

      true
    else
      false
    end
  end

  defp generate_backup_codes do
    for _ <- 1..@backup_code_count do
      :crypto.strong_rand_bytes(5) |> Base.encode16(case: :lower)
    end
  end

  defp build_qr_code(secret, email) do
    uri = NimbleTOTP.otpauth_uri("#{@issuer}:#{email}", secret, issuer: @issuer)

    {:ok, svg} =
      uri
      |> QRCode.create(:medium)
      |> QRCode.render(:svg)

    svg
  end

  # Encryption: AES-256-GCM using a key derived from the app's secret_key_base.
  # The key is never stored — it is derived at runtime.
  defp encryption_key do
    key_base = Application.fetch_env!(:zeny, ZenyWeb.Endpoint)[:secret_key_base]
    :crypto.hash(:sha256, key_base <> "2fa_secret_v1")
  end

  defp encrypt_secret(secret) do
    key = encryption_key()
    iv = :crypto.strong_rand_bytes(12)
    {ciphertext, tag} = :crypto.crypto_one_time_aead(:aes_256_gcm, key, iv, secret, "", true)
    (iv <> tag <> ciphertext) |> Base.encode64()
  end

  defp decrypt_secret(encrypted) do
    key = encryption_key()
    <<iv::binary-12, tag::binary-16, ciphertext::binary>> = Base.decode64!(encrypted)
    :crypto.crypto_one_time_aead(:aes_256_gcm, key, iv, ciphertext, "", tag, false)
  end

  defp hash_backup_code(code) do
    :crypto.hash(:sha256, code) |> Base.encode16(case: :lower)
  end
end
