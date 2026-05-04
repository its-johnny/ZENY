defmodule Zeny.Workers.SendAccountDeletionEmail do
  use Oban.Worker, queue: :emails, max_attempts: 5

  @moduledoc """
  Oban worker that sends an account deletion confirmation email.

  Sent before the account is anonymized so the user is notified that
  their deletion request has been received and will be processed.

  Job args:
  - `"user_id"` — UUID of the user being deleted.
  - `"email"` — email address to send the confirmation to (captured before
    anonymization so the address is still available).

  If the user record is not found (already anonymized), a minimal map is
  built from the args so the email can still be delivered.

  Exponential backoff: 15s, 30s, 1m, 5m, 15m.

  Requirements: 9.7, 40.3, 40.5
  """

  require Logger

  alias Zeny.Accounts
  alias Zeny.Emails.Templates
  alias Zeny.Mailer

  # Exponential backoff: 15s, 30s, 1m, 5m, 15m
  @impl Oban.Worker
  def backoff(%Oban.Job{attempt: attempt}) do
    trunc(:math.pow(2, attempt) * 15)
  end

  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"email" => email, "user_id" => user_id}}) do
    user =
      case Accounts.get_user(user_id) do
        nil ->
          # Account may already be anonymized — build minimal map from args
          %{email: email, username: "User"}

        found ->
          found
      end

    case user |> Templates.account_deletion() |> Mailer.deliver() do
      {:ok, _} ->
        Logger.info("Email sent", type: "account_deletion", recipient: email)
        :ok

      {:error, reason} ->
        {:error, reason}
    end
  end
end
