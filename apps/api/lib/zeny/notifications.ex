defmodule Zeny.Notifications do
  @moduledoc """
  High-level API for sending notification emails.

  Checks user notification preferences (channel and type) before enqueueing
  jobs, so callers don't need to worry about whether a user has opted out.

  All emails are sent asynchronously via `Zeny.Workers.SendEmailWorker`
  (Oban queue: `:emails`).

  ## Notification types

  Each notification belongs to one of three types:
  - `:account`   — security alerts, profile changes, password resets
  - `:events`    — event reminders, updates, cancellations
  - `:marketing` — promotions, newsletters, announcements

  Transactional notifications (password reset, invitations, account deletion
  confirmation) bypass preference checks because they are required for
  account security and legal compliance.

  Requirements: 62.5, 62.6, 62.7
  """

  alias Zeny.Accounts.User
  alias Zeny.Workers.SendEmailWorker

  # ---------------------------------------------------------------------------
  # Public API — account notifications (type: :account)
  # ---------------------------------------------------------------------------

  @doc """
  Enqueues a welcome email for the given user.

  Respects `notification_preferences` for the email channel and the
  `:account` notification type. Returns `{:ok, job}` or `{:ok, :skipped}`.
  """
  @spec send_welcome_email(User.t()) :: {:ok, Oban.Job.t()} | {:ok, :skipped}
  def send_welcome_email(%User{} = user) do
    if notifications_enabled?(user, :email, :account) do
      enqueue(%{
        "type" => "welcome",
        "user_id" => user.id,
        "email" => user.email,
        "username" => user.username,
        "language" => user.language || "ES"
      })
    else
      {:ok, :skipped}
    end
  end

  @doc """
  Enqueues a password reset email.

  Does NOT check notification preferences — password reset emails are
  transactional and must always be delivered regardless of preferences.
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
      "email" => user.email,
      "language" => user.language || "ES"
    })
  end

  # ---------------------------------------------------------------------------
  # Public API — event notifications (type: :events)
  # ---------------------------------------------------------------------------

  @doc """
  Enqueues an event reminder email for the given user.

  Respects `notification_preferences` for the email channel and the
  `:events` notification type. Returns `{:ok, job}` or `{:ok, :skipped}`.
  """
  @spec send_event_reminder_email(User.t(), map()) :: {:ok, Oban.Job.t()} | {:ok, :skipped}
  def send_event_reminder_email(%User{} = user, event_data) do
    if notifications_enabled?(user, :email, :events) do
      enqueue(%{
        "type" => "event_reminder",
        "user_id" => user.id,
        "email" => user.email,
        "event_id" => Map.get(event_data, :id),
        "event_title" => Map.get(event_data, :title)
      })
    else
      {:ok, :skipped}
    end
  end

  @doc """
  Enqueues an event update notification email for the given user.

  Respects `notification_preferences` for the email channel and the
  `:events` notification type. Returns `{:ok, job}` or `{:ok, :skipped}`.
  """
  @spec send_event_update_email(User.t(), map()) :: {:ok, Oban.Job.t()} | {:ok, :skipped}
  def send_event_update_email(%User{} = user, event_data) do
    if notifications_enabled?(user, :email, :events) do
      enqueue(%{
        "type" => "event_update",
        "user_id" => user.id,
        "email" => user.email,
        "event_id" => Map.get(event_data, :id),
        "event_title" => Map.get(event_data, :title)
      })
    else
      {:ok, :skipped}
    end
  end

  # ---------------------------------------------------------------------------
  # Public API — marketing notifications (type: :marketing)
  # ---------------------------------------------------------------------------

  @doc """
  Enqueues a marketing/promotional email for the given user.

  Respects `notification_preferences` for the email channel and the
  `:marketing` notification type. Marketing emails also honor the global
  unsubscribe (email channel disabled). Returns `{:ok, job}` or `{:ok, :skipped}`.

  Requirements: 62.6, 62.7
  """
  @spec send_marketing_email(User.t(), map()) :: {:ok, Oban.Job.t()} | {:ok, :skipped}
  def send_marketing_email(%User{} = user, email_data) do
    if notifications_enabled?(user, :email, :marketing) do
      enqueue(%{
        "type" => "marketing",
        "user_id" => user.id,
        "email" => user.email,
        "subject" => Map.get(email_data, :subject),
        "body" => Map.get(email_data, :body)
      })
    else
      {:ok, :skipped}
    end
  end

  # ---------------------------------------------------------------------------
  # Preference checking helpers (public for testing)
  # ---------------------------------------------------------------------------

  @doc """
  Returns `true` if the given notification channel and type are both enabled
  for the user.

  - `channel` is one of `:email`, `:push`, `:sms`
  - `type` is one of `:account`, `:events`, `:marketing`

  The channel check is a global gate: if the channel is disabled, no
  notifications of any type are sent via that channel. The type check is
  applied on top of the channel check.

  Requirements: 62.5, 62.6, 62.7
  """
  @spec notifications_enabled?(User.t(), :email | :push | :sms, :account | :events | :marketing) ::
          boolean()
  def notifications_enabled?(%User{notification_preferences: prefs}, channel, type)
      when is_map(prefs) do
    channel_key = Atom.to_string(channel)
    type_key = Atom.to_string(type)

    channel_enabled = Map.get(prefs, channel_key, true)
    type_enabled = prefs |> Map.get("types", %{}) |> Map.get(type_key, true)

    channel_enabled and type_enabled
  end

  # Default to enabled when preferences are not set (e.g. legacy records).
  def notifications_enabled?(_user, _channel, _type), do: true

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp enqueue(args) do
    args
    |> SendEmailWorker.new()
    |> Oban.insert()
  end
end
