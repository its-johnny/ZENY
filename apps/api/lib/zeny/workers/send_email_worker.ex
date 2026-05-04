defmodule Zeny.Workers.SendEmailWorker do
  use Oban.Worker,
    queue: :emails,
    max_attempts: 5,
    priority: 1

  @moduledoc """
  Unified Oban worker for sending all transactional emails.

  Supports the following email types (via the `"type"` arg):
  - `"welcome"`          — welcome email for new users
  - `"password_reset"`   — password reset link
  - `"invitation"`       — manager invitation
  - `"account_deletion"` — account deletion confirmation

  For `"welcome"` emails the worker also checks the user's
  `notification_preferences["email"]` flag and skips delivery when the
  user has opted out.

  Exponential backoff: 15s, 30s, 1m, 5m, 15m (attempt * 15 seconds base).

  On success, logs the email type and recipient via `Logger.info/2`.
  On failure, returns `{:error, reason}` so Oban retries with backoff.

  Requirements: 40.3, 40.5, 41.7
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
  def perform(%Oban.Job{args: %{"type" => "welcome"} = args}) do
    user_id = Map.fetch!(args, "user_id")

    case Accounts.get_user(user_id) do
      nil ->
        {:error, "User #{user_id} not found"}

      user ->
        if email_notifications_enabled?(user) do
          user
          |> Templates.welcome()
          |> deliver_and_log("welcome", user.email)
        else
          :ok
        end
    end
  end

  def perform(%Oban.Job{args: %{"type" => "password_reset"} = args}) do
    reset_token = Map.fetch!(args, "reset_token")

    # Support both user_id-based and email-based args for backward compatibility
    user =
      case Map.get(args, "user_id") do
        nil ->
          %{email: Map.fetch!(args, "email")}

        user_id ->
          case Accounts.get_user(user_id) do
            nil -> %{email: Map.fetch!(args, "email")}
            found -> found
          end
      end

    user
    |> Templates.password_reset(reset_token)
    |> deliver_and_log("password_reset", user.email)
  end

  def perform(%Oban.Job{args: %{"type" => "invitation"} = args}) do
    email = Map.fetch!(args, "email")
    company_name = Map.fetch!(args, "company_name")
    role = Map.fetch!(args, "role")
    invitation_token = Map.fetch!(args, "invitation_token")

    Templates.invitation(email, company_name, role, invitation_token)
    |> deliver_and_log("invitation", email)
  end

  def perform(%Oban.Job{args: %{"type" => "account_deletion"} = args}) do
    user_id = Map.fetch!(args, "user_id")
    fallback_email = Map.fetch!(args, "email")

    user =
      case Accounts.get_user(user_id) do
        nil ->
          # Account may already be anonymized — build minimal map from args
          %{email: fallback_email, username: "User"}

        found ->
          found
      end

    user
    |> Templates.account_deletion()
    |> deliver_and_log("account_deletion", user.email)
  end

  def perform(%Oban.Job{args: %{"type" => type}}) do
    {:error, "Unknown email type: #{type}"}
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  # Check notification_preferences["email"] for the user.
  # Defaults to true (send) when the preference is not set.
  defp email_notifications_enabled?(user) do
    prefs = Map.get(user, :notification_preferences) || %{}
    Map.get(prefs, "email", true)
  end

  defp deliver_and_log(email_struct, type, recipient) do
    case Mailer.deliver(email_struct) do
      {:ok, _} ->
        Logger.info("Email sent", type: type, recipient: recipient)
        :ok

      {:error, reason} ->
        {:error, reason}
    end
  end
end
