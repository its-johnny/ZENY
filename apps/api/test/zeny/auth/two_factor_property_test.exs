defmodule Zeny.Auth.TwoFactorPropertyTest do
  use Zeny.DataCase, async: false
  use ExUnitProperties

  @moduledoc """
  Property-based tests for Two-Factor Authentication.

  Property 7: 2FA is required when enabled
  Validates: Requirements 5.3
  """

  alias Zeny.Accounts
  alias Zeny.Auth.TwoFactor

  # ---------------------------------------------------------------------------
  # Generators
  # ---------------------------------------------------------------------------

  defp valid_email_gen do
    gen all local <- string(:alphanumeric, min_length: 3, max_length: 20),
            domain <- string(:alphanumeric, min_length: 3, max_length: 10),
            suffix <- positive_integer() do
      "#{local}#{suffix}@#{domain}.com"
    end
  end

  defp valid_username_gen do
    gen all base <- string(:alphanumeric, min_length: 3, max_length: 20),
            suffix <- positive_integer() do
      "#{base}#{suffix}"
    end
  end

  # ---------------------------------------------------------------------------
  # Property 7: 2FA is required when enabled
  # ---------------------------------------------------------------------------

  @tag :property
  property "login fails without TOTP when 2FA is enabled" do
    check all email <- valid_email_gen(),
              username <- valid_username_gen(),
              max_runs: 10 do
      password = "Password1!"

      {:ok, user} =
        Accounts.register_user(%{email: email, username: username, password: password})

      # Setup and enable 2FA
      {:ok, _setup} = TwoFactor.setup(user)
      record = get_two_factor_record(user.id)
      secret_bin = decrypt_secret_for_test(record.secret_encrypted)
      valid_totp = NimbleTOTP.verification_code(secret_bin)
      {:ok, _user} = TwoFactor.verify_and_enable(user, valid_totp)

      # Authenticate with correct password — must signal 2FA required
      result = Accounts.authenticate_user(email, password)
      assert {:ok, :two_factor_required, _user} = result
    end
  end

  @tag :property
  property "login succeeds with valid TOTP when 2FA is enabled" do
    check all email <- valid_email_gen(),
              username <- valid_username_gen(),
              max_runs: 10 do
      password = "Password1!"

      {:ok, user} =
        Accounts.register_user(%{email: email, username: username, password: password})

      # Setup and enable 2FA
      {:ok, _setup} = TwoFactor.setup(user)
      record = get_two_factor_record(user.id)
      secret_bin = decrypt_secret_for_test(record.secret_encrypted)
      valid_totp = NimbleTOTP.verification_code(secret_bin)
      {:ok, _user} = TwoFactor.verify_and_enable(user, valid_totp)

      # Authenticate — get the user back from the 2FA-required response
      {:ok, :two_factor_required, authed_user} = Accounts.authenticate_user(email, password)

      # Generate a fresh TOTP code and verify it
      fresh_totp = NimbleTOTP.verification_code(secret_bin)
      assert :ok = TwoFactor.verify_code(authed_user, fresh_totp)
    end
  end

  @tag :property
  property "login does not require TOTP when 2FA is not enabled" do
    check all email <- valid_email_gen(),
              username <- valid_username_gen(),
              max_runs: 10 do
      password = "Password1!"

      {:ok, _user} =
        Accounts.register_user(%{email: email, username: username, password: password})

      # No 2FA setup — authenticate should return {:ok, user} directly
      result = Accounts.authenticate_user(email, password)
      assert {:ok, %Zeny.Accounts.User{}} = result
    end
  end

  # ---------------------------------------------------------------------------
  # Test helpers — access internals only in test env
  # ---------------------------------------------------------------------------

  defp get_two_factor_record(user_id) do
    import Ecto.Query
    Zeny.Repo.one!(from t in Zeny.Auth.TwoFactorAuth, where: t.user_id == ^user_id)
  end

  # Replicates the decryption logic from TwoFactor for test assertions.
  defp decrypt_secret_for_test(encrypted) do
    key_base = Application.fetch_env!(:zeny, ZenyWeb.Endpoint)[:secret_key_base]
    key = :crypto.hash(:sha256, key_base <> "2fa_secret_v1")
    <<iv::binary-12, tag::binary-16, ciphertext::binary>> = Base.decode64!(encrypted)
    :crypto.crypto_one_time_aead(:aes_256_gcm, key, iv, ciphertext, "", tag, false)
  end
end
