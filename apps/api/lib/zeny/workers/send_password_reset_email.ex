defmodule Zeny.Workers.SendPasswordResetEmail do
  use Oban.Worker, queue: :emails, max_attempts: 5

  @moduledoc """
  Oban worker that sends a password reset email to the user.

  Args: `%{"email" => email, "reset_token" => token}`

  Exponential backoff: 15s, 30s, 1m, 5m, 15m.

  Requirements: 4.1, 40.3, 40.5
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
  def perform(%Oban.Job{args: %{"email" => email, "reset_token" => reset_token}}) do
    user = %{email: email}

    case user |> Templates.password_reset(reset_token) |> Mailer.deliver() do
      {:ok, _} ->
        Logger.info("Email sent", type: "password_reset", recipient: email)
        :ok

      {:error, reason} ->
        {:error, reason}
    end
  end
end
