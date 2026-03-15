defmodule Zeny.Auth.PhoneVerificationTest do
  use Zeny.DataCase, async: true

  @moduledoc """
  Unit tests for the phone verification OTP flow.
  Requirements: 6.2, 6.3, 6.4, 6.5
  """

  alias Zeny.Accounts.User
  alias Zeny.Auth.PhoneVerification
  alias Zeny.Auth.PhoneVerificationCode
  alias Zeny.Repo

  import Zeny.AccountsFixtures

  # Each test gets a unique phone to avoid Redis rate-limit cross-contamination.
  # Uses :crypto.strong_rand_bytes to ensure uniqueness across VM restarts
  # (System.unique_integer resets between runs, causing Redis key collisions).
  defp unique_phone do
    rand = :crypto.strong_rand_bytes(6) |> Base.encode16(case: :lower)
    "+34#{rand}"
  end

  # ---------------------------------------------------------------------------
  # request_verification/1
  # ---------------------------------------------------------------------------

  describe "request_verification/1" do
    test "returns :ok and stores a hashed code in the database" do
      phone = unique_phone()
      assert :ok = PhoneVerification.request_verification(phone)

      codes = Repo.all(PhoneVerificationCode)
      assert length(codes) == 1
      [code] = codes
      assert code.phone == phone
      assert code.verified_at == nil
      assert DateTime.compare(code.expires_at, DateTime.utc_now()) == :gt
    end

    test "code expires approximately 10 minutes from now" do
      phone = unique_phone()
      :ok = PhoneVerification.request_verification(phone)

      [code] = Repo.all(PhoneVerificationCode)
      diff = DateTime.diff(code.expires_at, DateTime.utc_now(), :second)
      assert diff >= 595
      assert diff <= 605
    end

    test "stores code as hash, not plaintext" do
      phone = unique_phone()
      :ok = PhoneVerification.request_verification(phone)

      [code] = Repo.all(PhoneVerificationCode)
      # A SHA-256 hex digest is 64 chars; a 6-digit OTP is not
      assert String.length(code.code_hash) == 64
      refute String.match?(code.code_hash, ~r/^\d{6}$/)
    end

    test "allows up to 3 requests per 5-minute window" do
      phone = unique_phone()
      assert :ok = PhoneVerification.request_verification(phone)
      assert :ok = PhoneVerification.request_verification(phone)
      assert :ok = PhoneVerification.request_verification(phone)
    end

    test "blocks the 4th request within the same window" do
      phone = unique_phone()
      PhoneVerification.request_verification(phone)
      PhoneVerification.request_verification(phone)
      PhoneVerification.request_verification(phone)

      assert {:error, :rate_limited} = PhoneVerification.request_verification(phone)
    end
  end

  # ---------------------------------------------------------------------------
  # confirm_verification/2
  # ---------------------------------------------------------------------------

  describe "confirm_verification/2" do
    test "valid OTP marks phone as verified" do
      phone = unique_phone()
      user = user_fixture_with_phone(phone)
      {plain_code, _record} = insert_otp_code(phone)

      assert {:ok, updated_user} = PhoneVerification.confirm_verification(user, plain_code)
      assert updated_user.phone_verified == true
    end

    test "valid OTP marks the code record as verified" do
      phone = unique_phone()
      user = user_fixture_with_phone(phone)
      {plain_code, record} = insert_otp_code(phone)

      assert {:ok, _} = PhoneVerification.confirm_verification(user, plain_code)

      updated = Repo.get!(PhoneVerificationCode, record.id)
      assert updated.verified_at != nil
    end

    test "returns error for invalid OTP" do
      phone = unique_phone()
      user = user_fixture_with_phone(phone)
      {plain_code, _record} = insert_otp_code(phone)

      # Use a code guaranteed to differ from the generated one
      wrong_code = if plain_code == "000000", do: "000001", else: "000000"
      assert {:error, :invalid_code} = PhoneVerification.confirm_verification(user, wrong_code)
    end

    test "increments attempts on invalid OTP" do
      phone = unique_phone()
      user = user_fixture_with_phone(phone)
      {plain_code, record} = insert_otp_code(phone)

      wrong_code = if plain_code == "000000", do: "000001", else: "000000"
      PhoneVerification.confirm_verification(user, wrong_code)

      updated = Repo.get!(PhoneVerificationCode, record.id)
      assert updated.attempts == 1
    end

    test "returns error for expired OTP" do
      phone = unique_phone()
      user = user_fixture_with_phone(phone)
      {plain_code, _record} = insert_otp_code(phone, expires_in: -1)

      assert {:error, :expired_code} = PhoneVerification.confirm_verification(user, plain_code)
    end

    test "returns error when no pending code exists" do
      phone = unique_phone()
      user = user_fixture_with_phone(phone)

      assert {:error, :no_pending_code} = PhoneVerification.confirm_verification(user, "123456")
    end

    test "returns error when user has no phone set" do
      user = user_fixture()

      assert {:error, :no_pending_code} = PhoneVerification.confirm_verification(user, "123456")
    end

    test "returns error after too many failed attempts" do
      phone = unique_phone()
      user = user_fixture_with_phone(phone)
      {plain_code, _record} = insert_otp_code(phone, attempts: 5)

      assert {:error, :too_many_attempts} =
               PhoneVerification.confirm_verification(user, plain_code)
    end

    test "already-verified code is not reusable" do
      phone = unique_phone()
      user = user_fixture_with_phone(phone)
      {plain_code, record} = insert_otp_code(phone)

      # Mark as already verified
      record
      |> PhoneVerificationCode.changeset(%{
        verified_at: DateTime.utc_now() |> DateTime.truncate(:second)
      })
      |> Repo.update!()

      assert {:error, :no_pending_code} =
               PhoneVerification.confirm_verification(user, plain_code)
    end
  end

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp user_fixture_with_phone(phone) do
    user = user_fixture()

    user
    |> User.phone_verified_changeset(%{phone: phone})
    |> Repo.update!()
  end

  defp insert_otp_code(phone, opts \\ []) do
    expires_in = Keyword.get(opts, :expires_in, 600)
    attempts = Keyword.get(opts, :attempts, 0)
    plain_code = String.pad_leading(to_string(:rand.uniform(1_000_000) |> rem(1_000_000)), 6, "0")
    code_hash = :crypto.hash(:sha256, plain_code) |> Base.encode16(case: :lower)

    expires_at =
      DateTime.utc_now()
      |> DateTime.add(expires_in, :second)
      |> DateTime.truncate(:second)

    created_at = DateTime.utc_now() |> DateTime.truncate(:second)

    record =
      %PhoneVerificationCode{}
      |> PhoneVerificationCode.changeset(%{
        phone: phone,
        code_hash: code_hash,
        attempts: attempts,
        expires_at: expires_at,
        created_at: created_at
      })
      |> Repo.insert!()

    {plain_code, record}
  end
end
