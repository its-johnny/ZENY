defmodule Zeny.Workers.SendPasswordResetEmail do
  use Oban.Worker, queue: :emails, max_attempts: 3

  @moduledoc "Oban worker that sends a password reset email to the user."

  import Swoosh.Email

  alias Zeny.Mailer

  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"email" => email, "reset_token" => reset_token}}) do
    email
    |> build_email(reset_token)
    |> Mailer.deliver()

    :ok
  end

  defp build_email(to_email, reset_token) do
    reset_url = reset_url(reset_token)

    new()
    |> to(to_email)
    |> from({"ZENY", "noreply@zeny.es"})
    |> subject("Reset your ZENY password")
    |> text_body("""
    Hi,

    You requested a password reset for your ZENY account.

    Click the link below to reset your password (expires in 1 hour):

    #{reset_url}

    If you did not request this, you can safely ignore this email.

    — The ZENY Team
    """)
  end

  defp reset_url(token) do
    base = Application.get_env(:zeny, :web_url, "https://zeny.es")
    "#{base}/reset-password?token=#{token}"
  end
end
