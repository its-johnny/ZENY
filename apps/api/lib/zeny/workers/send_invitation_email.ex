defmodule Zeny.Workers.SendInvitationEmail do
  use Oban.Worker, queue: :emails, max_attempts: 5

  @moduledoc """
  Oban worker that sends a manager invitation email.

  Args: `%{"email" => email, "company_name" => name, "role" => role, "invitation_token" => token}`
  Optional: `"language"` — locale for the email (defaults to "ES").

  Sets the Gettext locale before rendering the email template.

  Exponential backoff: 15s, 30s, 1m, 5m, 15m.

  Requirements: 11.1, 29.3, 40.3, 40.5
  """

  require Logger

  alias Zeny.Emails.Templates
  alias Zeny.Mailer

  # Exponential backoff: 15s, 30s, 1m, 5m, 15m
  @impl Oban.Worker
  def backoff(%Oban.Job{attempt: attempt}) do
    trunc(:math.pow(2, attempt) * 15)
  end

  @impl Oban.Worker
  def perform(%Oban.Job{
        args: %{
          "email" => email,
          "invitation_token" => token,
          "company_name" => company_name,
          "role" => role
        } = args
      }) do
    locale_user = %{language: Map.get(args, "language", "ES")}

    Templates.with_locale(locale_user, fn ->
      case Templates.invitation(email, company_name, role, token) |> Mailer.deliver() do
        {:ok, _} ->
          Logger.info("Email sent", type: "invitation", recipient: email)
          :ok

        {:error, reason} ->
          {:error, reason}
      end
    end)
  end
end
