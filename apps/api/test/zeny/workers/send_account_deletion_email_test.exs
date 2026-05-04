defmodule Zeny.Workers.SendAccountDeletionEmailTest do
  @moduledoc """
  Unit tests for SendAccountDeletionEmail worker.

  Tests cover:
  - Sending account deletion email to an existing user
  - Sending email using fallback data when user is already anonymized (not found)
  - Exponential backoff values

  Requirements: 41.3, 40.5
  """

  use Zeny.DataCase, async: true

  import Swoosh.TestAssertions
  import Zeny.AccountsFixtures

  alias Zeny.Workers.SendAccountDeletionEmail

  # ---------------------------------------------------------------------------
  # perform/1 — delivery
  # ---------------------------------------------------------------------------

  describe "perform/1" do
    test "sends account deletion email to user" do
      user = user_fixture()

      job = %Oban.Job{
        args: %{
          "user_id" => user.id,
          "email" => user.email
        }
      }

      assert :ok = SendAccountDeletionEmail.perform(job)

      assert_email_sent(subject: "Your ZENY account has been deleted")
    end

    test "email is sent to the correct recipient" do
      user = user_fixture()

      job = %Oban.Job{
        args: %{
          "user_id" => user.id,
          "email" => user.email
        }
      }

      assert :ok = SendAccountDeletionEmail.perform(job)

      assert_email_sent(fn email ->
        Enum.any?(email.to, fn {_name, addr} -> addr == user.email end)
      end)
    end

    test "sends email using fallback when user is anonymized (not found)" do
      # Simulate a scenario where the user has already been anonymized/deleted
      non_existent_id = Ecto.UUID.generate()
      fallback_email = "deleted_user@example.com"

      job = %Oban.Job{
        args: %{
          "user_id" => non_existent_id,
          "email" => fallback_email
        }
      }

      # Should still succeed using the fallback email from args
      assert :ok = SendAccountDeletionEmail.perform(job)

      assert_email_sent(fn email ->
        Enum.any?(email.to, fn {_name, addr} -> addr == fallback_email end)
      end)
    end

    test "fallback email has correct subject when user not found" do
      non_existent_id = Ecto.UUID.generate()

      job = %Oban.Job{
        args: %{
          "user_id" => non_existent_id,
          "email" => "fallback@example.com"
        }
      }

      assert :ok = SendAccountDeletionEmail.perform(job)

      assert_email_sent(subject: "Your ZENY account has been deleted")
    end
  end

  # ---------------------------------------------------------------------------
  # backoff/1
  # ---------------------------------------------------------------------------

  describe "backoff/1" do
    test "returns exponential backoff values" do
      # Exponential backoff: 2^attempt * 15
      assert SendAccountDeletionEmail.backoff(%Oban.Job{attempt: 1}) == 30
      assert SendAccountDeletionEmail.backoff(%Oban.Job{attempt: 2}) == 60
      assert SendAccountDeletionEmail.backoff(%Oban.Job{attempt: 3}) == 120
      assert SendAccountDeletionEmail.backoff(%Oban.Job{attempt: 4}) == 240
    end
  end
end
