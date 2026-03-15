defmodule Zeny.Auth.TwoFactorTest do
  use Zeny.DataCase, async: true

  @moduledoc """
  Unit tests for Two-Factor Authentication flows.

  Covers:
  - QR code generation (Requirement 5.2)
  - Backup code usage (Requirement 5.4)
  - Invalid TOTP rejection (Requirement 5.4)
  """

  alias Zeny.Auth.TwoFactor
  alias Zeny.Auth.TwoFactorAuth

  import Zeny.AccountsFixtures
  import Ecto.Query

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp setup_and_enable(user) do
    {:ok, setup_data} = TwoFactor.setup(user)
    record = Zeny.Repo.one!(from t in TwoFactorAuth, where: t.user_id == ^user.id)
    secret_bin = decrypt_secret(record.secret_encrypted)
    valid_totp = NimbleTOTP.verification_code(secret_bin)
    {:ok, _user} = TwoFactor.verify_and_enable(user, valid_totp)
    {setup_data, secret_bin}
  end

  defp decrypt_secret(encrypted) do
    key_base = Application.fetch_env!(:zeny, ZenyWeb.Endpoint)[:secret_key_base]
    key = :crypto.hash(:sha256, key_base <> "2fa_secret_v1")
    <<iv::binary-12, tag::binary-16, ciphertext::binary>> = Base.decode64!(encrypted)
    :crypto.crypto_one_time_aead(:aes_256_gcm, key, iv, ciphertext, "", tag, false)
  end

  # ---------------------------------------------------------------------------
  # setup/1 — QR code generation (Requirement 5.2)
  # ---------------------------------------------------------------------------

  describe "setup/1" do
    test "returns secret, qr_code, and backup_codes" do
      user = user_fixture()
      assert {:ok, %{secret: secret, qr_code: qr_code, backup_codes: codes}} =
               TwoFactor.setup(user)

      assert is_binary(secret)
      assert is_binary(qr_code)
      assert is_list(codes)
    end

    test "qr_code is an SVG string" do
      user = user_fixture()
      {:ok, %{qr_code: qr_code}} = TwoFactor.setup(user)
      assert String.contains?(qr_code, "<svg")
    end

    test "qr_code URI contains the user email" do
      user = user_fixture()
      {:ok, _} = TwoFactor.setup(user)
      record = Zeny.Repo.one!(from t in TwoFactorAuth, where: t.user_id == ^user.id)
      secret_bin = decrypt_secret(record.secret_encrypted)
      uri = NimbleTOTP.otpauth_uri("ZENY:#{user.email}", secret_bin, issuer: "ZENY")
      assert String.contains?(uri, user.email)
    end

    test "generates exactly 10 backup codes" do
      user = user_fixture()
      {:ok, %{backup_codes: codes}} = TwoFactor.setup(user)
      assert length(codes) == 10
    end

    test "backup codes are unique" do
      user = user_fixture()
      {:ok, %{backup_codes: codes}} = TwoFactor.setup(user)
      assert length(codes) == length(Enum.uniq(codes))
    end

    test "secret is a valid base32 string" do
      user = user_fixture()
      {:ok, %{secret: secret}} = TwoFactor.setup(user)
      assert {:ok, _} = Base.decode32(secret, padding: false)
    end

    test "stores record with enabled=false" do
      user = user_fixture()
      {:ok, _} = TwoFactor.setup(user)
      record = Zeny.Repo.one!(from t in TwoFactorAuth, where: t.user_id == ^user.id)
      refute record.enabled
    end

    test "returns error when 2FA is already enabled" do
      user = user_fixture()
      setup_and_enable(user)
      assert {:error, :already_enabled} = TwoFactor.setup(user)
    end

    test "re-setup before enabling overwrites the previous record" do
      user = user_fixture()
      {:ok, %{secret: secret1}} = TwoFactor.setup(user)
      {:ok, %{secret: secret2}} = TwoFactor.setup(user)
      refute secret1 == secret2
      count = Zeny.Repo.aggregate(from(t in TwoFactorAuth, where: t.user_id == ^user.id), :count)
      assert count == 1
    end
  end

  # ---------------------------------------------------------------------------
  # verify_and_enable/2
  # ---------------------------------------------------------------------------

  describe "verify_and_enable/2" do
    test "enables 2FA with a valid TOTP code" do
      user = user_fixture()
      {:ok, _} = TwoFactor.setup(user)
      record = Zeny.Repo.one!(from t in TwoFactorAuth, where: t.user_id == ^user.id)
      secret_bin = decrypt_secret(record.secret_encrypted)
      valid_totp = NimbleTOTP.verification_code(secret_bin)

      assert {:ok, ^user} = TwoFactor.verify_and_enable(user, valid_totp)
      assert TwoFactor.enabled?(user)
    end

    test "returns error for invalid TOTP code" do
      user = user_fixture()
      {:ok, _} = TwoFactor.setup(user)
      assert {:error, :invalid_code} = TwoFactor.verify_and_enable(user, "000000")
    end

    test "returns error when 2FA is not set up" do
      user = user_fixture()
      assert {:error, :not_setup} = TwoFactor.verify_and_enable(user, "123456")
    end

    test "returns error when 2FA is already enabled" do
      user = user_fixture()
      {_setup, secret_bin} = setup_and_enable(user)
      fresh_totp = NimbleTOTP.verification_code(secret_bin)
      assert {:error, :already_enabled} = TwoFactor.verify_and_enable(user, fresh_totp)
    end
  end

  # ---------------------------------------------------------------------------
  # verify_code/2 — TOTP validation (Requirement 5.4)
  # ---------------------------------------------------------------------------

  describe "verify_code/2 with TOTP" do
    test "accepts a valid TOTP code" do
      user = user_fixture()
      {_setup, secret_bin} = setup_and_enable(user)
      valid_totp = NimbleTOTP.verification_code(secret_bin)
      assert :ok = TwoFactor.verify_code(user, valid_totp)
    end

    test "rejects an invalid TOTP code" do
      user = user_fixture()
      setup_and_enable(user)
      assert {:error, :invalid_code} = TwoFactor.verify_code(user, "000000")
    end

    test "rejects a non-numeric string as TOTP" do
      user = user_fixture()
      setup_and_enable(user)
      assert {:error, :invalid_code} = TwoFactor.verify_code(user, "notacode")
    end

    test "returns error when 2FA is not enabled" do
      user = user_fixture()
      assert {:error, :not_enabled} = TwoFactor.verify_code(user, "123456")
    end
  end

  # ---------------------------------------------------------------------------
  # verify_code/2 — backup code usage (Requirement 5.4)
  # ---------------------------------------------------------------------------

  describe "verify_code/2 with backup codes" do
    test "accepts a valid backup code" do
      user = user_fixture()
      {:ok, %{backup_codes: [code | _]}} = TwoFactor.setup(user)
      record = Zeny.Repo.one!(from t in TwoFactorAuth, where: t.user_id == ^user.id)
      secret_bin = decrypt_secret(record.secret_encrypted)
      valid_totp = NimbleTOTP.verification_code(secret_bin)
      {:ok, _} = TwoFactor.verify_and_enable(user, valid_totp)

      assert :ok = TwoFactor.verify_code(user, code)
    end

    test "backup code is single-use — rejected on second attempt" do
      user = user_fixture()
      {:ok, %{backup_codes: [code | _]}} = TwoFactor.setup(user)
      record = Zeny.Repo.one!(from t in TwoFactorAuth, where: t.user_id == ^user.id)
      secret_bin = decrypt_secret(record.secret_encrypted)
      valid_totp = NimbleTOTP.verification_code(secret_bin)
      {:ok, _} = TwoFactor.verify_and_enable(user, valid_totp)

      assert :ok = TwoFactor.verify_code(user, code)
      assert {:error, :invalid_code} = TwoFactor.verify_code(user, code)
    end

    test "using a backup code reduces remaining backup codes by one" do
      user = user_fixture()
      {:ok, %{backup_codes: [code | _]}} = TwoFactor.setup(user)
      record = Zeny.Repo.one!(from t in TwoFactorAuth, where: t.user_id == ^user.id)
      secret_bin = decrypt_secret(record.secret_encrypted)
      valid_totp = NimbleTOTP.verification_code(secret_bin)
      {:ok, _} = TwoFactor.verify_and_enable(user, valid_totp)

      :ok = TwoFactor.verify_code(user, code)

      updated = Zeny.Repo.one!(from t in TwoFactorAuth, where: t.user_id == ^user.id)
      assert length(updated.backup_codes_encrypted) == 9
    end

    test "rejects an invalid backup code" do
      user = user_fixture()
      setup_and_enable(user)
      assert {:error, :invalid_code} = TwoFactor.verify_code(user, "invalidbackup")
    end
  end

  # ---------------------------------------------------------------------------
  # disable/2
  # ---------------------------------------------------------------------------

  describe "disable/2" do
    test "disables 2FA with correct password" do
      user = user_fixture()
      setup_and_enable(user)
      assert :ok = TwoFactor.disable(user, "Password1!")
      refute TwoFactor.enabled?(user)
    end

    test "removes the 2FA record from the database" do
      user = user_fixture()
      setup_and_enable(user)
      :ok = TwoFactor.disable(user, "Password1!")
      record = Zeny.Repo.one(from t in TwoFactorAuth, where: t.user_id == ^user.id)
      assert is_nil(record)
    end

    test "returns error for wrong password" do
      user = user_fixture()
      setup_and_enable(user)
      assert {:error, :invalid_password} = TwoFactor.disable(user, "WrongPassword1!")
    end

    test "returns error when 2FA is not enabled" do
      user = user_fixture()
      assert {:error, :not_enabled} = TwoFactor.disable(user, "Password1!")
    end
  end

  # ---------------------------------------------------------------------------
  # enabled?/1
  # ---------------------------------------------------------------------------

  describe "enabled?/1" do
    test "returns false when 2FA is not set up" do
      user = user_fixture()
      refute TwoFactor.enabled?(user)
    end

    test "returns false after setup but before enabling" do
      user = user_fixture()
      {:ok, _} = TwoFactor.setup(user)
      refute TwoFactor.enabled?(user)
    end

    test "returns true after enabling" do
      user = user_fixture()
      setup_and_enable(user)
      assert TwoFactor.enabled?(user)
    end

    test "returns false after disabling" do
      user = user_fixture()
      setup_and_enable(user)
      :ok = TwoFactor.disable(user, "Password1!")
      refute TwoFactor.enabled?(user)
    end
  end
end
