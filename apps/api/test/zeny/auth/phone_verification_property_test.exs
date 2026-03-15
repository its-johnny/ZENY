defmodule Zeny.Auth.PhoneVerificationPropertyTest do
  use Zeny.DataCase, async: false
  use ExUnitProperties

  @moduledoc """
  Property-based tests for phone verification.

  Property 26: Phone verification state transition
  Validates: Requirements 6.3
  """

  alias Zeny.Accounts
  alias Zeny.Accounts.User
  alias Zeny.Auth.PhoneVerification
  alias Zeny.Auth.PhoneVerificationCode
  alias Zeny.Repo

  # ---------------------------------------------------------------------------
  # Generators
  # ---------------------------------------------------------------------------

  defp valid_phone_gen do
    gen all country_code <- member_of(["+34", "+1", "+44", "+49"]),
            number <- integer(100_000_000..999_999_999) do
      "#{country_code}#{number}"
    end
  end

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
  # Property 26: Phone verification state transition
  # ---------------------------------------------------------------------------

  @tag :property
  property "phone_verified is set to true after valid OTP confirmation" do
    check all email <- valid_email_gen(),
              username <- valid_username_gen(),
              phone <- valid_phone_gen() do
      {:ok, user} =
        Accounts.register_user(%{email: email, username: username, password: "Password1!"})

      # Assign a phone number to the user
      user =
        user
        |> User.phone_verified_changeset(%{phone: phone})
        |> Repo.update!()

      # phone_verified must be false before verification
      assert user.phone_verified == false

      # Insert a valid OTP code directly (bypassing rate limiting)
      {plain_code, _record} = insert_otp_code(phone)

      # Confirm verification
      assert {:ok, updated_user} = PhoneVerification.confirm_verification(user, plain_code)

      # phone_verified must be true after successful verification
      assert updated_user.phone_verified == true

      # Persisted state must also reflect the change
      persisted = Repo.get!(Zeny.Accounts.User, user.id)
      assert persisted.phone_verified == true
    end
  end

  # ---------------------------------------------------------------------------
  # Helper: insert OTP code directly, bypassing rate limiting
  # ---------------------------------------------------------------------------

  defp insert_otp_code(phone, opts \\ []) do
    expires_in = Keyword.get(opts, :expires_in, 600)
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
        expires_at: expires_at,
        created_at: created_at
      })
      |> Repo.insert!()

    {plain_code, record}
  end
end
