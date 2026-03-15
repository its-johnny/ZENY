defmodule Zeny.Auth.PhoneVerification do
  @moduledoc """
  Handles phone number verification via OTP (One-Time Password).

  Flow:
  1. `request_verification/1` — generates a 6-digit OTP, stores its SHA-256
     hash, enqueues an SMS job, and enforces rate limiting.
  2. `confirm_verification/2` — verifies the OTP, marks the phone as verified
     on the user record, and tracks failed attempts.

  Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6
  """

  import Ecto.Query

  alias Zeny.Accounts.User
  alias Zeny.Auth.PhoneVerificationCode
  alias Zeny.Repo
  alias Zeny.Workers.SendPhoneVerificationSms

  # OTP expires after 10 minutes (Requirement 6.2)
  @otp_expiry_seconds 10 * 60

  # Rate limit: 3 requests per 5 minutes per phone (Requirement 6.5)
  @rate_limit_key_prefix "phone_otp:"
  @rate_limit_max 3
  @rate_limit_window_ms 5 * 60 * 1_000

  # Maximum verification attempts before the code is considered exhausted
  @max_attempts 5

  # ---------------------------------------------------------------------------
  # Request
  # ---------------------------------------------------------------------------

  @doc """
  Requests a phone verification OTP for the given phone number.

  - Rate-limited to #{@rate_limit_max} requests per 5 minutes per phone.
  - Generates a 6-digit OTP, stores its SHA-256 hash in the DB.
  - Enqueues an Oban job to send the SMS.

  Returns `:ok` or `{:error, :rate_limited}`.
  """
  @spec request_verification(String.t()) :: :ok | {:error, :rate_limited}
  def request_verification(phone) do
    normalized = normalize_phone(phone)

    case check_rate_limit(normalized) do
      :ok ->
        do_request(normalized)
        :ok

      :error ->
        {:error, :rate_limited}
    end
  end

  # ---------------------------------------------------------------------------
  # Confirmation
  # ---------------------------------------------------------------------------

  @doc """
  Confirms a phone verification OTP for the given user.

  - Finds the most recent unexpired, unverified code for the phone.
  - Verifies the plain OTP against the stored hash.
  - Marks the phone as verified on the user record.
  - Tracks failed attempts.

  Returns `{:ok, user}` or `{:error, reason}` where reason is one of:
  `:no_pending_code`, `:expired_code`, `:invalid_code`, `:too_many_attempts`.
  """
  @spec confirm_verification(User.t(), String.t()) ::
          {:ok, User.t()}
          | {:error, :no_pending_code | :expired_code | :invalid_code | :too_many_attempts}
  def confirm_verification(%User{} = user, plain_code) do
    with {:ok, record} <- find_pending_code(user.phone),
         :ok <- check_not_expired(record),
         :ok <- check_attempts(record),
         :ok <- verify_code(record, plain_code, user.phone) do
      mark_verified(record)
      {:ok, mark_phone_verified(user)}
    end
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp do_request(phone) do
    plain_code = generate_otp()

    expires_at =
      DateTime.utc_now()
      |> DateTime.add(@otp_expiry_seconds, :second)
      |> DateTime.truncate(:second)

    created_at = DateTime.utc_now() |> DateTime.truncate(:second)

    %PhoneVerificationCode{}
    |> PhoneVerificationCode.changeset(%{
      phone: phone,
      code_hash: hash_code(plain_code),
      expires_at: expires_at,
      created_at: created_at
    })
    |> Repo.insert!()

    %{phone: phone, code: plain_code}
    |> SendPhoneVerificationSms.new()
    |> Oban.insert!()
  end

  defp find_pending_code(nil), do: {:error, :no_pending_code}

  defp find_pending_code(phone) do
    result =
      from(c in PhoneVerificationCode,
        where: c.phone == ^phone and is_nil(c.verified_at),
        order_by: [desc: c.created_at],
        limit: 1
      )
      |> Repo.one()

    case result do
      nil -> {:error, :no_pending_code}
      record -> {:ok, record}
    end
  end

  defp check_not_expired(%PhoneVerificationCode{expires_at: expires_at}) do
    if DateTime.compare(expires_at, DateTime.utc_now()) == :gt,
      do: :ok,
      else: {:error, :expired_code}
  end

  defp check_attempts(%PhoneVerificationCode{attempts: attempts}) do
    if attempts < @max_attempts,
      do: :ok,
      else: {:error, :too_many_attempts}
  end

  defp verify_code(%PhoneVerificationCode{} = record, plain_code, _phone) do
    if hash_code(plain_code) == record.code_hash do
      :ok
    else
      increment_attempts(record)
      {:error, :invalid_code}
    end
  end

  defp increment_attempts(%PhoneVerificationCode{} = record) do
    record
    |> PhoneVerificationCode.changeset(%{attempts: record.attempts + 1})
    |> Repo.update!()
  end

  defp mark_verified(%PhoneVerificationCode{} = record) do
    record
    |> PhoneVerificationCode.changeset(%{
      verified_at: DateTime.utc_now() |> DateTime.truncate(:second)
    })
    |> Repo.update!()
  end

  defp mark_phone_verified(%User{} = user) do
    user
    |> User.phone_verified_changeset(%{phone_verified: true})
    |> Repo.update!()
  end

  defp generate_otp do
    # 6-digit zero-padded code
    :rand.uniform(1_000_000)
    |> rem(1_000_000)
    |> Integer.to_string()
    |> String.pad_leading(6, "0")
  end

  defp hash_code(code) do
    :crypto.hash(:sha256, code) |> Base.encode16(case: :lower)
  end

  defp normalize_phone(phone) do
    phone |> String.trim() |> String.replace(~r/\s+/, "")
  end

  defp check_rate_limit(phone) do
    key = @rate_limit_key_prefix <> phone

    case Zeny.RateLimiter.hit(key, @rate_limit_window_ms, @rate_limit_max) do
      {:allow, _count} -> :ok
      {:deny, _limit} -> :error
    end
  end
end
