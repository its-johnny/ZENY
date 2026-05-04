defmodule Zeny.Notifications do
  @moduledoc """
  High-level API for sending notification emails.

  Checks user email preferences before enqueueing jobs, so callers don't
  need to worry about whether a user has opted out.

  All emails are sent asynchronously via `Zeny.Workers.SendEmailWorker`
  (Oban queue: `:emails`).
  """

  alias Zeny.Accounts.User
  alias Zeny.Workers.SendEmailWorker

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc """
  Enqueues a welcome email for the given user.

  Respects `notification_preferences["email"]`. Returns `{:ok, job}` or
  `{:ok, :skipped}` when the user has opted out.
  """
  @spec send_welcome_email(User.t()) :: {:ok, Oban.Job.t()} | {:ok, :skipped}
  def send_welcome_email(%User{} = user) do
    if email_enabled?(user) do
      enqueue(%{
        "type" => "welcome",
        "user_id" => user.id,
        "email" => user.email,
        "username" => user.username
      })
    else
      {:ok, :skipped}
    end
  end

  @doc """
  Enqueues a password reset email.

  Does NOT check notification preferences — password reset emails are
  transactional and must always be delivered.
  """
  @spec send_password_reset_email(String.t(), String.t()) :: {:ok, Oban.Job.t()}
  def send_password_reset_email(email, reset_token) do
    enqueue(%{
      "type" => "password_reset",
      "email" => email,
      "reset_token" => reset_token
    })
  end

  @doc """
  Enqueues a manager invitation email.

  Does NOT check notification preferences — invitation emails are
  transactional.
  """
  @spec send_invitation_email(String.t(), String.t(), String.t(), String.t()) ::
          {:ok, Oban.Job.t()}
  def send_invitation_email(email, invitation_token, company_name, role) do
    enqueue(%{
      "type" => "invitation",
      "email" => email,
      "invitation_token" => invitation_token,
      "company_name" => company_name,
      "role" => role
    })
  end

  @doc """
  Enqueues an account deletion confirmation email.

  Does NOT check notification preferences — deletion confirmation emails
  are transactional.
  """
  @spec send_account_deletion_email(User.t()) :: {:ok, Oban.Job.t()}
  def send_account_deletion_email(%User{} = user) do
    enqueue(%{
      "type" => "account_deletion",
      "user_id" => user.id,
      "email" => user.email
    })
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp email_enabled?(%User{notification_preferences: prefs}) when is_map(prefs) do
    Map.get(prefs, "email", true)
  end

  defp email_enabled?(_), do: true

  defp enqueue(args) do
    args
    |> SendEmailWorker.new()
    |> Oban.insert()
  end
end
