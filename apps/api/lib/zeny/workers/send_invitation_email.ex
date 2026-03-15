defmodule Zeny.Workers.SendInvitationEmail do
  use Oban.Worker, queue: :emails, max_attempts: 3

  @moduledoc "Oban worker that sends a manager invitation email."

  import Swoosh.Email

  alias Zeny.Mailer

  @impl Oban.Worker
  def perform(%Oban.Job{
        args: %{
          "email" => email,
          "invitation_token" => token,
          "company_name" => company_name,
          "role" => role
        }
      }) do
    email
    |> build_email(token, company_name, role)
    |> Mailer.deliver()

    :ok
  end

  defp build_email(to_email, token, company_name, role) do
    accept_url = accept_url(token)
    role_label = String.capitalize(String.downcase(role))

    new()
    |> to(to_email)
    |> from({"ZENY", "noreply@zeny.es"})
    |> subject("You've been invited to join #{company_name} on ZENY")
    |> text_body("""
    Hi,

    You have been invited to join #{company_name} on ZENY as a #{role_label}.

    Click the link below to accept the invitation (expires in 7 days):

    #{accept_url}

    If you do not have a ZENY account, you will be prompted to create one.

    If you did not expect this invitation, you can safely ignore this email.

    — The ZENY Team
    """)
  end

  defp accept_url(token) do
    base = Application.get_env(:zeny, :web_url, "https://zeny.es")
    "#{base}/invitations/accept?token=#{token}"
  end
end
