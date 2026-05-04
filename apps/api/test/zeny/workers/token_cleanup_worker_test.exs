defmodule Zeny.Workers.TokenCleanupWorkerTest do
  use Zeny.DataCase, async: true

  @moduledoc "Unit tests for TokenCleanupWorker."

  alias Zeny.Auth.PasswordResetToken
  alias Zeny.Auth.PhoneVerificationCode
  alias Zeny.Repo
  alias Zeny.Workers.TokenCleanupWorker

  import Zeny.AccountsFixtures

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp insert_password_reset_token(user_id, expires_at) do
    Repo.insert!(%PasswordResetToken{
      user_id: user_id,
      token_hash: :crypto.strong_rand_bytes(32) |> Base.encode16(case: :lower),
      expires_at: expires_at,
      created_at: DateTime.utc_now() |> DateTime.truncate(:second)
    })
  end

  defp insert_phone_verification_code(phone, expires_at) do
    Repo.insert!(%PhoneVerificationCode{
      phone: phone,
      code_hash: :crypto.strong_rand_bytes(16) |> Base.encode16(case: :lower),
      expires_at: expires_at,
      created_at: DateTime.utc_now() |> DateTime.truncate(:second)
    })
  end

  defp past_datetime(seconds_ago \\ 3600) do
    DateTime.utc_now()
    |> DateTime.add(-seconds_ago, :second)
    |> DateTime.truncate(:second)
  end

  defp future_datetime(seconds_ahead \\ 3600) do
    DateTime.utc_now()
    |> DateTime.add(seconds_ahead, :second)
    |> DateTime.truncate(:second)
  end

  # ---------------------------------------------------------------------------
  # Password reset token cleanup
  # ---------------------------------------------------------------------------

  describe "perform/1 - password reset tokens" do
    test "deletes expired password reset tokens" do
      user = user_fixture()
      insert_password_reset_token(user.id, past_datetime())

      assert :ok = TokenCleanupWorker.perform(%Oban.Job{args: %{}})

      assert Repo.all(PasswordResetToken) == []
    end

    test "keeps non-expired password reset tokens" do
      user = user_fixture()
      token = insert_password_reset_token(user.id, future_datetime())

      assert :ok = TokenCleanupWorker.perform(%Oban.Job{args: %{}})

      assert [kept] = Repo.all(PasswordResetToken)
      assert kept.id == token.id
    end

    test "deletes only expired tokens when both expired and valid exist" do
      user = user_fixture()
      _expired = insert_password_reset_token(user.id, past_datetime())
      valid = insert_password_reset_token(user.id, future_datetime())

      assert :ok = TokenCleanupWorker.perform(%Oban.Job{args: %{}})

      remaining = Repo.all(PasswordResetToken)
      assert length(remaining) == 1
      assert hd(remaining).id == valid.id
    end

    test "handles no tokens gracefully" do
      assert :ok = TokenCleanupWorker.perform(%Oban.Job{args: %{}})
      assert Repo.all(PasswordResetToken) == []
    end
  end

  # ---------------------------------------------------------------------------
  # Phone verification code cleanup
  # ---------------------------------------------------------------------------

  describe "perform/1 - phone verification codes" do
    test "deletes expired phone verification codes" do
      insert_phone_verification_code("+34600000001", past_datetime())

      assert :ok = TokenCleanupWorker.perform(%Oban.Job{args: %{}})

      assert Repo.all(PhoneVerificationCode) == []
    end

    test "keeps non-expired phone verification codes" do
      code = insert_phone_verification_code("+34600000002", future_datetime())

      assert :ok = TokenCleanupWorker.perform(%Oban.Job{args: %{}})

      assert [kept] = Repo.all(PhoneVerificationCode)
      assert kept.id == code.id
    end

    test "deletes only expired codes when both expired and valid exist" do
      _expired = insert_phone_verification_code("+34600000003", past_datetime())
      valid = insert_phone_verification_code("+34600000004", future_datetime())

      assert :ok = TokenCleanupWorker.perform(%Oban.Job{args: %{}})

      remaining = Repo.all(PhoneVerificationCode)
      assert length(remaining) == 1
      assert hd(remaining).id == valid.id
    end

    test "handles no codes gracefully" do
      assert :ok = TokenCleanupWorker.perform(%Oban.Job{args: %{}})
      assert Repo.all(PhoneVerificationCode) == []
    end
  end

  # ---------------------------------------------------------------------------
  # Combined cleanup
  # ---------------------------------------------------------------------------

  describe "perform/1 - combined cleanup" do
    test "cleans up both expired tokens and codes in a single run" do
      user = user_fixture()
      insert_password_reset_token(user.id, past_datetime())
      insert_phone_verification_code("+34600000005", past_datetime())

      valid_token = insert_password_reset_token(user.id, future_datetime())
      valid_code = insert_phone_verification_code("+34600000006", future_datetime())

      assert :ok = TokenCleanupWorker.perform(%Oban.Job{args: %{}})

      assert [kept_token] = Repo.all(PasswordResetToken)
      assert kept_token.id == valid_token.id

      assert [kept_code] = Repo.all(PhoneVerificationCode)
      assert kept_code.id == valid_code.id
    end
  end
end
