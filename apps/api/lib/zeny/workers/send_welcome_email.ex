defmodule Zeny.Workers.SendWelcomeEmail do
  use Oban.Worker, queue: :emails, max_attempts: 5

  @moduledoc """
  Oban worker that sends a welcome email to newly registered users.

  Args: `%{"user_id" => user_id}`

  Sets the Gettext locale from the user's language preference before
  rendering the email template.

  Exponential backoff: 15s, 30s, 1m, 5m, 15m.

  Requirements: 29.3, 40.3, 40.5, 41.3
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
  def perform(%Oban.Job{args: %{"user_id" => user_id}}) do
    case Accounts.get_user(user_id) do
      nil ->
        {:error, "User #{user_id} not found"}

      user ->
        deliver_welcome_email(user)
    end
  end

  defp deliver_welcome_email(user) do
    if email_notifications_enabled?(user) do
      Templates.with_locale(user, fn ->
        case user |> Templates.welcome() |> Mailer.deliver() do
          {:ok, _} ->
            Logger.info("Email sent", type: "welcome", recipient: user.email)
            :ok

          {:error, reason} ->
            {:error, reason}
        end
      end)
    else
      :ok
    end
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp email_notifications_enabled?(user) do
    prefs = Map.get(user, :notification_preferences) || %{}
    Map.get(prefs, "email", true)
  end
end
