defmodule Zeny.Workers.SendAccountDeletionEmail do
  use Oban.Worker, queue: :emails, max_attempts: 3

  @moduledoc """
  Oban worker that sends an account deletion confirmation email.

  Sent before the account is anonymized so the user is notified that
  their deletion request has been received and will be processed.

  Job args:
  - `"user_id"` — UUID of the user being deleted.
  - `"email"` — email address to send the confirmation to (captured before
    anonymization so the address is still available).

  Requirements: 9.7
  """

  import Swoosh.Email

  alias Zeny.Mailer

  @impl Oban.Worker
  @doc "Sends the account deletion confirmation email."
  def perform(%Oban.Job{args: %{"email" => email, "user_id" => _user_id}}) do
    email
    |> build_email()
    |> Mailer.deliver()

    :ok
  end

  defp build_email(to_email) do
    new()
    |> to(to_email)
    |> from({"ZENY", "noreply@zeny.es"})
    |> subject("Your ZENY account has been deleted")
    |> text_body("""
    Hi,

    We have received your account deletion request and your ZENY account
    has been permanently deleted.

    Your personal data has been anonymized in accordance with our Privacy
    Policy and GDPR obligations. Audit logs are retained for compliance
    purposes as required by law.

    If you did not request this deletion, please contact support immediately
    at support@zeny.es.

    — The ZENY Team
    """)
  end
end
