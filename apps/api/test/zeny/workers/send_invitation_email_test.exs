defmodule Zeny.Workers.SendInvitationEmailTest do
  @moduledoc """
  Unit tests for SendInvitationEmail worker.

  Tests cover:
  - Sending invitation email with correct subject containing company name
  - Email body contains role and accept URL
  - Exponential backoff values

  Requirements: 41.3, 40.5
  """

  use Zeny.DataCase, async: true

  import Swoosh.TestAssertions

  alias Zeny.Workers.SendInvitationEmail

  # ---------------------------------------------------------------------------
  # perform/1 — delivery
  # ---------------------------------------------------------------------------

  describe "perform/1" do
    test "sends invitation email with correct subject containing company name" do
      job = %Oban.Job{
        args: %{
          "email" => "manager@example.com",
          "company_name" => "Acme Corp",
          "role" => "manager",
          "invitation_token" => "inv_token_abc"
        }
      }

      assert :ok = SendInvitationEmail.perform(job)

      assert_email_sent(fn email ->
        String.contains?(email.subject, "Acme Corp")
      end)
    end

    test "email is sent to the correct recipient" do
      job = %Oban.Job{
        args: %{
          "email" => "invited@example.com",
          "company_name" => "Test Company",
          "role" => "manager",
          "invitation_token" => "some_token"
        }
      }

      assert :ok = SendInvitationEmail.perform(job)

      assert_email_sent(fn email ->
        Enum.any?(email.to, fn {_name, addr} -> addr == "invited@example.com" end)
      end)
    end

    test "email body contains the role label" do
      job = %Oban.Job{
        args: %{
          "email" => "manager@example.com",
          "company_name" => "Acme Corp",
          "role" => "manager",
          "invitation_token" => "inv_token_abc"
        }
      }

      assert :ok = SendInvitationEmail.perform(job)

      assert_email_sent(fn email ->
        # Role is capitalized in the template
        String.contains?(email.text_body, "Manager")
      end)
    end

    test "email body contains the accept invitation URL" do
      token = "unique_invitation_token_xyz"

      job = %Oban.Job{
        args: %{
          "email" => "manager@example.com",
          "company_name" => "Acme Corp",
          "role" => "manager",
          "invitation_token" => token
        }
      }

      assert :ok = SendInvitationEmail.perform(job)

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
      assert SendInvitationEmail.backoff(%Oban.Job{attempt: 1}) == 30
      assert SendInvitationEmail.backoff(%Oban.Job{attempt: 2}) == 60
      assert SendInvitationEmail.backoff(%Oban.Job{attempt: 3}) == 120
      assert SendInvitationEmail.backoff(%Oban.Job{attempt: 4}) == 240
    end
  end
end
