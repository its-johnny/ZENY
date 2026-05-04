defmodule Zeny.Workers.SendPasswordResetEmailTest do
  @moduledoc """
  Unit tests for SendPasswordResetEmail worker.

  Tests cover:
  - Sending password reset email with correct subject and token URL
  - Exponential backoff values

  Requirements: 41.3, 40.5
  """

  use Zeny.DataCase, async: true

  import Swoosh.TestAssertions

  alias Zeny.Workers.SendPasswordResetEmail

  # ---------------------------------------------------------------------------
  # perform/1 — delivery
  # ---------------------------------------------------------------------------

  describe "perform/1" do
    test "sends password reset email" do
      job = %Oban.Job{
        args: %{
          "email" => "user@example.com",
          "reset_token" => "reset_token_abc123"
        }
      }

      assert :ok = SendPasswordResetEmail.perform(job)

      assert_email_sent(fn email ->
        email.subject == "Reset your ZENY password"
      end)
    end

    test "email is sent to the correct recipient" do
      job = %Oban.Job{
        args: %{
          "email" => "recipient@example.com",
          "reset_token" => "some_token"
        }
      }

      assert :ok = SendPasswordResetEmail.perform(job)

      assert_email_sent(fn email ->
        Enum.any?(email.to, fn {_name, addr} -> addr == "recipient@example.com" end)
      end)
    end

    test "email body contains the reset token URL" do
      token = "unique_token_xyz_789"

      job = %Oban.Job{
        args: %{
          "email" => "user@example.com",
          "reset_token" => token
        }
      }

      assert :ok = SendPasswordResetEmail.perform(job)

      assert_email_sent(fn email ->
        String.contains?(email.text_body, token)
      end)
    end
  end

  # ---------------------------------------------------------------------------
  # backoff/1
  # ---------------------------------------------------------------------------

  describe "backoff/1" do
    test "returns exponential backoff values" do
      # Exponential backoff: 2^attempt * 15
      assert SendPasswordResetEmail.backoff(%Oban.Job{attempt: 1}) == 30
      assert SendPasswordResetEmail.backoff(%Oban.Job{attempt: 2}) == 60
      assert SendPasswordResetEmail.backoff(%Oban.Job{attempt: 3}) == 120
      assert SendPasswordResetEmail.backoff(%Oban.Job{attempt: 4}) == 240
    end
  end
end
