defmodule Zeny.Emails.Templates do
  @moduledoc """
  Centralised email template builder for all ZENY transactional emails.

  Each public function returns a `%Swoosh.Email{}` struct ready to be
  delivered via `Zeny.Mailer.deliver/1`.

  Brand palette (inline CSS — email clients strip external stylesheets):
  - Primary purple:   #7B2FBE
  - Violet:           #C026D3
  - Magenta:          #E040FB
  - Dark background:  #0A0A0F
  - Card background:  #12121A
  - Primary text:     #FFFFFF
  - Secondary text:   #A0A0B8

  Requirements: 41.3, 41.4
  """

  import Swoosh.Email

  alias Zeny.Mailer

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc """
  Builds a welcome email for a newly registered user.

  `user` must have `:email` and `:username` fields.
  Includes an unsubscribe link in the footer.
  """
  @spec welcome(map()) :: Swoosh.Email.t()
  def welcome(user) do
    new()
    |> from(Mailer.from_address())
    |> to(user.email)
    |> subject("Welcome to ZENY, #{user.username}!")
    |> text_body(welcome_text(user))
    |> html_body(welcome_html(user))
  end

  @doc """
  Builds a password reset email.

  `user` must have `:email`. `reset_token` is the plain-text token string.
  """
  @spec password_reset(map(), String.t()) :: Swoosh.Email.t()
  def password_reset(user, reset_token) do
    url = reset_url(reset_token)

    new()
    |> from(Mailer.from_address())
    |> to(user.email)
    |> subject("Reset your ZENY password")
    |> text_body(password_reset_text(url))
    |> html_body(password_reset_html(url))
  end

  @doc """
  Builds a manager invitation email.

  - `email`            — recipient email address
  - `company_name`     — name of the company the user is invited to
  - `role`             — role label (e.g. "manager")
  - `invitation_token` — plain-text invitation token
  """
  @spec invitation(String.t(), String.t(), String.t(), String.t()) :: Swoosh.Email.t()
  def invitation(email, company_name, role, invitation_token) do
    url = invitation_url(invitation_token)
    role_label = role |> String.downcase() |> String.capitalize()

    new()
    |> from(Mailer.from_address())
    |> to(email)
    |> subject("You've been invited to join #{company_name} on ZENY")
    |> text_body(invitation_text(company_name, role_label, url))
    |> html_body(invitation_html(company_name, role_label, url))
  end

  @doc """
  Builds an account deletion confirmation email.

  `user` must have `:email` and `:username` fields.
  """
  @spec account_deletion(map()) :: Swoosh.Email.t()
  def account_deletion(user) do
    new()
    |> from(Mailer.from_address())
    |> to(user.email)
    |> subject("Your ZENY account has been deleted")
    |> text_body(account_deletion_text(user))
    |> html_body(account_deletion_html(user))
  end

  # ---------------------------------------------------------------------------
  # URL helpers
  # ---------------------------------------------------------------------------

  defp reset_url(token) do
    base = Application.get_env(:zeny, :web_url, "https://zeny.es")
    "#{base}/reset-password?token=#{token}"
  end

  defp invitation_url(token) do
    base = Application.get_env(:zeny, :web_url, "https://zeny.es")
    "#{base}/invitations/accept?token=#{token}"
  end

  defp unsubscribe_url_for(user) do
    case Zeny.Accounts.Unsubscribe.unsubscribe_url(user) do
      {:ok, url} -> url
      {:error, _} -> nil
    end
  end

  # ---------------------------------------------------------------------------
  # Plain-text bodies
  # ---------------------------------------------------------------------------

  defp welcome_text(user) do
    """
    Welcome to ZENY, #{user.username}!
    ===================================

    Your account has been created successfully. You're now part of the ZENY
    community — discover events, connect with venues, and make every experience
    unforgettable.

    Get started at https://zeny.es

    If you have any questions, reach out to us at support@zeny.es.

    — The ZENY Team
    """
  end

  defp password_reset_text(url) do
    """
    Reset your ZENY password
    ========================

    You requested a password reset for your ZENY account.

    Click the link below to reset your password (expires in 1 hour):

    #{url}

    If you did not request this, you can safely ignore this email.

    — The ZENY Team
    """
  end

  defp invitation_text(company_name, role_label, url) do
    """
    You've been invited to join #{company_name} on ZENY
    ====================================================

    You have been invited to join #{company_name} on ZENY as a #{role_label}.

    Click the link below to accept the invitation (expires in 7 days):

    #{url}

    If you do not have a ZENY account, you will be prompted to create one.
    If you did not expect this invitation, you can safely ignore this email.

    — The ZENY Team
    """
  end

  defp account_deletion_text(user) do
    """
    Your ZENY account has been deleted
    ===================================

    Hi #{user.username},

    We have received your account deletion request and your ZENY account
    has been permanently deleted.

    Your personal data has been anonymized in accordance with our Privacy
    Policy and GDPR obligations. Audit logs are retained for compliance
    purposes as required by law.

    If you did not request this deletion, please contact support immediately
    at support@zeny.es.

    — The ZENY Team
    """
  end

  # ---------------------------------------------------------------------------
  # HTML bodies (inline CSS only)
  # ---------------------------------------------------------------------------

  defp welcome_html(user) do
    content = """
    <h1 style="font-size:24px;font-weight:700;color:#FFFFFF;margin:0 0 16px;">
      Welcome to ZENY, #{user.username}!
    </h1>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 16px;">
      Your account has been created successfully. You're now part of the ZENY
      community — discover events, connect with venues, and make every experience
      unforgettable.
    </p>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 24px;">
      Click the button below to get started.
    </p>
    <a href="https://zeny.es"
       style="display:inline-block;padding:12px 24px;background-color:#7B2FBE;color:#FFFFFF;text-decoration:none;border-radius:6px;font-size:16px;font-weight:600;">
      Get Started
    </a>
    <hr style="border:none;border-top:1px solid #1F1F2E;margin:32px 0;" />
    <p style="font-size:14px;line-height:1.6;color:#A0A0B8;margin:0;">
      If you have any questions, reach out to us at
      <a href="mailto:support@zeny.es" style="color:#7B2FBE;text-decoration:underline;">support@zeny.es</a>.
    </p>
    """

    html_layout(content, unsubscribe_url_for(user))
  end

  defp password_reset_html(url) do
    content = """
    <h1 style="font-size:24px;font-weight:700;color:#FFFFFF;margin:0 0 16px;">
      Reset your password
    </h1>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 16px;">
      You requested a password reset for your ZENY account. Click the button
      below to choose a new password. This link expires in
      <strong style="color:#FFFFFF;">1 hour</strong>.
    </p>
    <a href="#{url}"
       style="display:inline-block;padding:12px 24px;background-color:#7B2FBE;color:#FFFFFF;text-decoration:none;border-radius:6px;font-size:16px;font-weight:600;margin:8px 0 24px;">
      Reset Password
    </a>
    <p style="font-size:13px;line-height:1.6;color:#A0A0B8;word-break:break-all;margin:0 0 16px;">
      If the button doesn't work, copy and paste this link into your browser:<br />
      #{url}
    </p>
    <hr style="border:none;border-top:1px solid #1F1F2E;margin:32px 0;" />
    <p style="font-size:14px;line-height:1.6;color:#A0A0B8;margin:0;">
      If you did not request a password reset, you can safely ignore this email.
    </p>
    """

    html_layout(content, nil)
  end

  defp invitation_html(company_name, role_label, url) do
    content = """
    <h1 style="font-size:24px;font-weight:700;color:#FFFFFF;margin:0 0 16px;">
      You've been invited to join #{company_name}
    </h1>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 16px;">
      You have been invited to join
      <strong style="color:#FFFFFF;">#{company_name}</strong> on ZENY as a
      <strong style="color:#FFFFFF;">#{role_label}</strong>.
    </p>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 24px;">
      Click the button below to accept the invitation. This link expires in
      <strong style="color:#FFFFFF;">7 days</strong>.
    </p>
    <a href="#{url}"
       style="display:inline-block;padding:12px 24px;background-color:#7B2FBE;color:#FFFFFF;text-decoration:none;border-radius:6px;font-size:16px;font-weight:600;margin:8px 0 24px;">
      Accept Invitation
    </a>
    <p style="font-size:13px;line-height:1.6;color:#A0A0B8;word-break:break-all;margin:0 0 16px;">
      If the button doesn't work, copy and paste this link into your browser:<br />
      #{url}
    </p>
    <hr style="border:none;border-top:1px solid #1F1F2E;margin:32px 0;" />
    <p style="font-size:14px;line-height:1.6;color:#A0A0B8;margin:0;">
      If you do not have a ZENY account, you will be prompted to create one.
      If you did not expect this invitation, you can safely ignore this email.
    </p>
    """

    html_layout(content, nil)
  end

  defp account_deletion_html(user) do
    content = """
    <h1 style="font-size:24px;font-weight:700;color:#FFFFFF;margin:0 0 16px;">
      Your account has been deleted
    </h1>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 16px;">
      Hi <strong style="color:#FFFFFF;">#{user.username}</strong>,
    </p>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 16px;">
      We have received your account deletion request and your ZENY account
      has been <strong style="color:#FFFFFF;">permanently deleted</strong>.
    </p>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 16px;">
      Your personal data has been anonymized in accordance with our Privacy
      Policy and GDPR obligations. Audit logs are retained for compliance
      purposes as required by law.
    </p>
    <hr style="border:none;border-top:1px solid #1F1F2E;margin:32px 0;" />
    <p style="font-size:14px;line-height:1.6;color:#A0A0B8;margin:0;">
      If you did not request this deletion, please contact support immediately
      at <a href="mailto:support@zeny.es" style="color:#7B2FBE;text-decoration:underline;">support@zeny.es</a>.
    </p>
    """

    html_layout(content, nil)
  end

  # ---------------------------------------------------------------------------
  # Shared HTML layout (inline CSS, max-width 600px)
  # ---------------------------------------------------------------------------

  defp html_layout(content, unsubscribe_url \\ nil) do
    year = Date.utc_today().year

    """
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>ZENY</title>
    </head>
    <body style="margin:0;padding:0;background-color:#0A0A0F;font-family:system-ui,-apple-system,sans-serif;color:#FFFFFF;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
             style="background-color:#0A0A0F;">
        <tr>
          <td align="center" style="padding:40px 20px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                   style="max-width:600px;width:100%;">

              <!-- Header -->
              <tr>
                <td align="center"
                    style="padding-bottom:32px;border-bottom:1px solid #1F1F2E;">
                  <span style="font-size:28px;font-weight:800;color:#7B2FBE;letter-spacing:-0.5px;">
                    ZENY
                  </span>
                </td>
              </tr>

              <!-- Card body -->
              <tr>
                <td style="background-color:#12121A;border-radius:12px;padding:40px 32px;margin-top:24px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td>
                        #{content}
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td align="center"
                    style="padding-top:32px;font-size:13px;color:#A0A0B8;border-top:1px solid #1F1F2E;margin-top:24px;">
                  <p style="margin:0 0 8px;">© #{year} ZENY. All rights reserved.</p>
                  <p style="margin:0 0 8px;">
                    <a href="mailto:support@zeny.es"
                       style="color:#A0A0B8;text-decoration:underline;">support@zeny.es</a>
                  </p>
                  #{if unsubscribe_url do
                    "<p style=\"margin:0;\"><a href=\"#{unsubscribe_url}\" style=\"color:#A0A0B8;text-decoration:underline;\">Unsubscribe</a></p>"
                  else
                    ""
                  end}
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
    """
  end
end
