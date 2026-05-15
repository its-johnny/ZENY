defmodule Zeny.Workers.SendPasswordResetEmail do
  use Oban.Worker, queue: :emails, max_attempts: 5

  @moduledoc """
  Oban worker that sends a password reset email to the user.

  Args: `%{"email" => email, "reset_token" => token}`
  Optional: `"user_id"` — if provided, the user's language preference is used.
            `"language"` — fallback language when user_id is not available.

  Sets the Gettext locale from the user's language preference before
  rendering the email template.

  Exponential backoff: 15s, 30s, 1m, 5m, 15m.

  Requirements: 4.1, 29.3, 40.3, 40.5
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
  def perform(%Oban.Job{args: %{"email" => email, "reset_token" => reset_token} = args}) do
    user =
      case Map.get(args, "user_id") do
        nil ->
          %{email: email, language: Map.get(args, "language", "ES")}

        user_id ->
          case Accounts.get_user(user_id) do
            nil -> %{email: email, language: Map.get(args, "language", "ES")}
            found -> found
          end
      end

    Templates.with_locale(user, fn ->
      case user |> Templates.password_reset(reset_token) |> Mailer.deliver() do
        {:ok, _} ->
          Logger.info("Email sent", type: "password_reset", recipient: email)
          :ok

        {:error, reason} ->
          {:error, reason}
      end
    end)
  end
end
