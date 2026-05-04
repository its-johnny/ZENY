defmodule Zeny.Workers.TokenCleanupWorker do
  use Oban.Worker, queue: :default, max_attempts: 3

  @moduledoc """
  Oban worker that periodically cleans up expired authentication tokens.

  Performs two cleanup operations:
  1. Deletes expired password reset tokens (where `expires_at` is in the past).
  2. Deletes expired phone verification codes (where `expires_at` is in the past).

  Scheduled daily at 2 AM via Oban.Plugins.Cron.

  Requirements: 40.1, 40.2
  """

  require Logger

  import Ecto.Query

  alias Zeny.Auth.PasswordResetToken
  alias Zeny.Auth.PhoneVerificationCode
  alias Zeny.Repo

  @impl Oban.Worker
  @doc "Performs the token cleanup job."
  def perform(%Oban.Job{}) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)

    reset_count = delete_expired_password_reset_tokens(now)
    verification_count = delete_expired_phone_verification_codes(now)

    Logger.info(
      "[TokenCleanupWorker] Cleaned up #{reset_count} expired password reset token(s) " <>
        "and #{verification_count} expired phone verification code(s)"
    )

    :ok
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp delete_expired_password_reset_tokens(now) do
    {count, _} =
      Repo.delete_all(from t in PasswordResetToken, where: t.expires_at < ^now)

    count
  end

  defp delete_expired_phone_verification_codes(now) do
    {count, _} =
      Repo.delete_all(from c in PhoneVerificationCode, where: c.expires_at < ^now)

    count
  end
end
