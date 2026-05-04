defmodule Zeny.Workers.SendEmailWorkerTest do
  @moduledoc """
  Unit tests for SendEmailWorker.

  Tests cover:
  - Job enqueueing with correct args for each email type
  - perform/1 for each email type renders and delivers successfully
  - Notification preference opt-out (email not sent when unsubscribed)

  Requirements: 41.3, 40.5
  """

  use Zeny.DataCase, async: true

  import Swoosh.TestAssertions
  import Zeny.AccountsFixtures

  alias Zeny.Accounts
  alias Zeny.Workers.SendEmailWorker

  # ---------------------------------------------------------------------------
  # Job enqueueing
  # ---------------------------------------------------------------------------

  describe "enqueueing welcome email" do
    test "enqueues job with correct args" do
      Oban.Testing.with_testing_mode(:manual, fn ->
        args = %{
          "type" => "welcome",
          "user_id" => "some-user-id",
          "email" => "user@example.com",
          "username" => "testuser"
        }

        {:ok, _job} = args |> SendEmailWorker.new() |> Oban.insert()

        assert_enqueued(
          worker: SendEmailWorker,
          args: %{
            "type" => "welcome",
            "email" => "user@example.com",
            "username" => "testuser"
          }
        )
      end)
    end
  end

  describe "enqueueing password_reset email" do
    test "enqueues job with correct args" do
      Oban.Testing.with_testing_mode(:manual, fn ->
        args = %{
          "type" => "password_reset",
          "email" => "user@example.com",
          "reset_token" => "abc123token"
        }

        {:ok, _job} = args |> SendEmailWorker.new() |> Oban.insert()

        assert_enqueued(
          worker: SendEmailWorker,
          args: %{
            "type" => "password_reset",
            "email" => "user@example.com",
            "reset_token" => "abc123token"
          }
        )
      end)
    end
  end

  describe "enqueueing invitation email" do
    test "enqueues job with correct args" do
      Oban.Testing.with_testing_mode(:manual, fn ->
        args = %{
          "type" => "invitation",
          "email" => "manager@example.com",
          "invitation_token" => "inv_token_xyz",
          "company_name" => "Acme Corp",
          "role" => "MANAGER"
        }

        {:ok, _job} = args |> SendEmailWorker.new() |> Oban.insert()

        assert_enqueued(
          worker: SendEmailWorker,
          args: %{
            "type" => "invitation",
            "email" => "manager@example.com",
            "company_name" => "Acme Corp"
          }
        )
      end)
    end
  end

  describe "enqueueing account_deletion email" do
    test "enqueues job with correct args" do
      Oban.Testing.with_testing_mode(:manual, fn ->
        args = %{
          "type" => "account_deletion",
          "user_id" => "some-user-id",
          "email" => "user@example.com"
        }

        {:ok, _job} = args |> SendEmailWorker.new() |> Oban.insert()

        assert_enqueued(
          worker: SendEmailWorker,
          args: %{
            "type" => "account_deletion",
            "email" => "user@example.com"
          }
        )
      end)
    end
  end

  # ---------------------------------------------------------------------------
  # perform/1 — delivery
  # ---------------------------------------------------------------------------

  describe "perform/1 - welcome email" do
    test "delivers welcome email successfully" do
      user = user_fixture()

      job = %Oban.Job{
        args: %{
          "type" => "welcome",
          "user_id" => user.id,
          "email" => user.email,
          "username" => user.username
        }
      }

      assert :ok = SendEmailWorker.perform(job)

      assert_email_sent(subject: "Welcome to ZENY, #{user.username}!")
    end

    test "delivers welcome email with correct subject" do
      user = user_fixture()

      job = %Oban.Job{
        args: %{
          "type" => "welcome",
          "user_id" => user.id,
          "email" => user.email,
          "username" => user.username
        }
      }

      assert :ok = SendEmailWorker.perform(job)

      assert_email_sent(fn email ->
        String.contains?(email.subject, "Welcome to ZENY")
      end)
    end
  end

  describe "perform/1 - password_reset email" do
    test "delivers password reset email successfully" do
      job = %Oban.Job{
        args: %{
          "type" => "password_reset",
          "email" => "user@example.com",
          "reset_token" => "reset_token_abc"
        }
      }

      assert :ok = SendEmailWorker.perform(job)

      assert_email_sent(fn email ->
        email.subject == "Reset your ZENY password"
      end)
    end

    test "includes reset token in email body" do
      token = "unique_reset_token_xyz"

      job = %Oban.Job{
        args: %{
          "type" => "password_reset",
          "email" => "user@example.com",
          "reset_token" => token
        }
      }

      assert :ok = SendEmailWorker.perform(job)

      assert_email_sent(fn email ->
        String.contains?(email.text_body, token)
      end)
    end
  end

  describe "perform/1 - invitation email" do
    test "delivers invitation email successfully" do
      job = %Oban.Job{
        args: %{
          "type" => "invitation",
          "email" => "manager@example.com",
          "invitation_token" => "inv_token_abc",
          "company_name" => "Acme Corp",
          "role" => "MANAGER"
        }
      }

      assert :ok = SendEmailWorker.perform(job)

      assert_email_sent(fn email ->
        String.contains?(String.downcase(email.subject), "invited")
      end)
    end

    test "includes company name and role in email body" do
      job = %Oban.Job{
        args: %{
          "type" => "invitation",
          "email" => "manager@example.com",
          "invitation_token" => "inv_token_abc",
          "company_name" => "Acme Corp",
          "role" => "MANAGER"
        }
      }

      assert :ok = SendEmailWorker.perform(job)

      assert_email_sent(fn email ->
        String.contains?(email.text_body, "Acme Corp") and
          String.contains?(email.text_body, "Manager")
      end)
    end
  end

  describe "perform/1 - account_deletion email" do
    test "delivers account deletion email successfully" do
      user = user_fixture()

      job = %Oban.Job{
        args: %{
          "type" => "account_deletion",
          "user_id" => user.id,
          "email" => user.email
        }
      }

      assert :ok = SendEmailWorker.perform(job)

      assert_email_sent(subject: "Your ZENY account has been deleted")
    end
  end

  describe "perform/1 - unknown type" do
    test "returns error for unknown email type" do
      job = %Oban.Job{args: %{"type" => "unknown"}}

      assert {:error, "Unknown email type: unknown"} = SendEmailWorker.perform(job)
    end
  end

  describe "perform/1 - user not found" do
    test "returns error when user is not found for welcome email" do
      non_existent_id = Ecto.UUID.generate()

      job = %Oban.Job{
        args: %{
          "type" => "welcome",
          "user_id" => non_existent_id
        }
      }

      assert {:error, "User " <> _} = SendEmailWorker.perform(job)
    end
  end

  # ---------------------------------------------------------------------------
  # backoff/1
  # ---------------------------------------------------------------------------

  describe "backoff/1" do
    test "returns exponential backoff: attempt 1 → 30" do
      assert SendEmailWorker.backoff(%Oban.Job{attempt: 1}) == 30
    end

    test "returns exponential backoff: attempt 2 → 60" do
      assert SendEmailWorker.backoff(%Oban.Job{attempt: 2}) == 60
    end

    test "returns exponential backoff: attempt 3 → 120" do
      assert SendEmailWorker.backoff(%Oban.Job{attempt: 3}) == 120
    end

    test "returns exponential backoff: attempt 4 → 240" do
      assert SendEmailWorker.backoff(%Oban.Job{attempt: 4}) == 240
    end
  end

  # ---------------------------------------------------------------------------
  # Oban job enqueueing — queue assertion
  # ---------------------------------------------------------------------------

  describe "Oban job enqueueing" do
    test "enqueues job in the :emails queue" do
      user = user_fixture()

      {:ok, _job} =
        SendEmailWorker.new(%{"type" => "welcome", "user_id" => user.id})
        |> Oban.insert()

      assert_enqueued(worker: SendEmailWorker, queue: :emails)
    end
  end

  # ---------------------------------------------------------------------------
  # Notification preferences — opt-out
  # ---------------------------------------------------------------------------

  describe "notification preferences" do
    test "does not send welcome email when user has opted out of email notifications" do
      user = user_fixture()

      # Opt the user out of email notifications
      {:ok, updated_user} =
        Accounts.update_profile(user, %{
          notification_preferences: %{"email" => false, "push" => true, "sms" => false}
        })

      job = %Oban.Job{
        args: %{
          "type" => "welcome",
          "user_id" => updated_user.id,
          "email" => updated_user.email,
          "username" => updated_user.username
        }
      }

      assert :ok = SendEmailWorker.perform(job)

      # No email should have been sent
      refute_email_sent()
    end

    test "sends welcome email when user has email notifications enabled" do
      user = user_fixture()

      # Ensure email is enabled (default)
      {:ok, updated_user} =
        Accounts.update_profile(user, %{
          notification_preferences: %{"email" => true, "push" => true, "sms" => false}
        })

      job = %Oban.Job{
        args: %{
          "type" => "welcome",
          "user_id" => updated_user.id,
          "email" => updated_user.email,
          "username" => updated_user.username
        }
      }

      assert :ok = SendEmailWorker.perform(job)

      assert_email_sent(fn email ->
        String.contains?(email.subject, "Welcome to ZENY")
      end)
    end

    test "always sends password_reset email regardless of notification preferences" do
      user = user_fixture()

      # Opt the user out of email notifications
      {:ok, updated_user} =
        Accounts.update_profile(user, %{
          notification_preferences: %{"email" => false, "push" => false, "sms" => false}
        })

      job = %Oban.Job{
        args: %{
          "type" => "password_reset",
          "email" => updated_user.email,
          "reset_token" => "some_token"
        }
      }

      assert :ok = SendEmailWorker.perform(job)

      # Password reset is transactional — must always be sent
      assert_email_sent(fn email ->
        email.subject == "Reset your ZENY password"
      end)
    end
  end
end
