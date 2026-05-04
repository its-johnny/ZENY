defmodule Zeny.Workers.SendWelcomeEmailTest do
  @moduledoc """
  Unit tests for SendWelcomeEmail worker.

  Tests cover:
  - Sending welcome email for existing user
  - Skipping email when user has opted out of email notifications
  - Error handling when user is not found

  Requirements: 40.3, 40.5, 41.3
  """

  use Zeny.DataCase, async: true

  import Swoosh.TestAssertions
  import Zeny.AccountsFixtures

  alias Zeny.Accounts
  alias Zeny.Workers.SendWelcomeEmail

  # ---------------------------------------------------------------------------
  # perform/1 — delivery
  # ---------------------------------------------------------------------------

  describe "perform/1" do
    test "sends welcome email for existing user" do
      user = user_fixture()

      job = %Oban.Job{args: %{"user_id" => user.id}}

      assert :ok = SendWelcomeEmail.perform(job)

      assert_email_sent(fn email ->
        String.contains?(email.subject, "Welcome to ZENY")
      end)
    end

    test "skips email when user has opted out of email notifications" do
      user = user_fixture()

      # Opt the user out of email notifications
      {:ok, updated_user} =
        Accounts.update_profile(user, %{
          notification_preferences: %{"email" => false, "push" => true, "sms" => false}
        })

      job = %Oban.Job{args: %{"user_id" => updated_user.id}}

      assert :ok = SendWelcomeEmail.perform(job)

      # No email should have been sent
      refute_email_sent()
    end

    test "returns error when user is not found" do
      non_existent_id = Ecto.UUID.generate()

      job = %Oban.Job{args: %{"user_id" => non_existent_id}}

      assert {:error, message} = SendWelcomeEmail.perform(job)
      assert String.contains?(message, "not found")
    end
  end

  # ---------------------------------------------------------------------------
  # backoff/1
  # ---------------------------------------------------------------------------

  describe "backoff/1" do
    test "returns exponential backoff values" do
      # Exponential backoff: 2^attempt * 15
      assert SendWelcomeEmail.backoff(%Oban.Job{attempt: 1}) == 30
      assert SendWelcomeEmail.backoff(%Oban.Job{attempt: 2}) == 60
      assert SendWelcomeEmail.backoff(%Oban.Job{attempt: 3}) == 120
      assert SendWelcomeEmail.backoff(%Oban.Job{attempt: 4}) == 240
    end
  end
end
