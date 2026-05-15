defmodule Zeny.Emails.Templates do
  @moduledoc """
  Centralised email template builder for all ZENY transactional emails.

  Each public function returns a `%Swoosh.Email{}` struct ready to be
  delivered via `Zeny.Mailer.deliver/1`.

  All user-facing strings are resolved via `Gettext.dgettext/4` from the
  `"emails"` domain so that emails are rendered in the recipient's preferred
  locale. Callers must set the Gettext locale before invoking template
  functions (see `with_locale/2`).

  Brand palette (inline CSS — email clients strip external stylesheets):
  - Primary purple:   #7B2FBE
  - Violet:           #C026D3
  - Magenta:          #E040FB
  - Dark background:  #0A0A0F
  - Card background:  #12121A
  - Primary text:     #FFFFFF
  - Secondary text:   #A0A0B8

  Requirements: 29.3, 41.3, 41.4
  """

  import Swoosh.Email

  alias Zeny.Mailer

  # ---------------------------------------------------------------------------
  # Locale helpers
  # ---------------------------------------------------------------------------

  @doc """
  Executes `fun` with the Gettext locale set to the user's language preference.

  The user's `language` field stores "ES" or "EN" (uppercase). This helper
  normalizes it to lowercase for Gettext and restores the previous locale
  after execution.

  ## Examples

      Templates.with_locale(user, fn ->
        Templates.welcome(user)
      end)
  """
  @spec with_locale(map(), (-> result)) :: result when result: var
  def with_locale(user, fun) when is_function(fun, 0) do
    locale = user_locale(user)
    Gettext.put_locale(ZenyWeb.Gettext, locale)
    fun.()
  end

  @doc """
  Resolves the Gettext locale from a user map or struct.

  Normalizes the user's `language` field ("ES"/"EN") to lowercase ("es"/"en").
  Falls back to "es" (the default locale) when the field is nil or missing.
  """
  @spec user_locale(map()) :: String.t()
  def user_locale(user) do
    case Map.get(user, :language) || Map.get(user, "language") do
      nil -> "es"
      lang -> String.downcase(lang)
    end
  end

  # Convenience for translating email domain strings
  defp t(msgid) do
    Gettext.dgettext(ZenyWeb.Gettext, "emails", msgid)
  end

  defp t(msgid, bindings) do
    Gettext.dgettext(ZenyWeb.Gettext, "emails", msgid, bindings)
  end

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc """
  Builds a welcome email for a newly registered user.

  `user` must have `:email` and `:username` fields.
  Includes an unsubscribe link in the footer.

  The caller should wrap this in `with_locale/2` to set the correct locale.
  """
  @spec welcome(map()) :: Swoosh.Email.t()
  def welcome(user) do
    new()
    |> from(Mailer.from_address())
    |> to(user.email)
    |> subject(t("welcome_subject"))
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
    |> subject(t("password_reset_subject"))
    |> text_body(password_reset_text(user, url))
    |> html_body(password_reset_html(user, url))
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
    |> subject("#{t("invitation_subject")} #{company_name}")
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
    |> subject(t("account_deletion_subject"))
    |> text_body(account_deletion_text(user))
    |> html_body(account_deletion_html(user))
  end

  @doc """
  Builds a data export ready email.

  - `email`        — recipient email address
  - `download_url` — presigned URL for the export file
  """
  @spec data_export_ready(String.t(), String.t()) :: Swoosh.Email.t()
  def data_export_ready(email, download_url) do
    new()
    |> from(Mailer.from_address())
    |> to(email)
    |> subject(t("data_export_ready_subject"))
    |> text_body(data_export_ready_text(download_url))
    |> html_body(data_export_ready_html(download_url))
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
    name = Map.get(user, :username) || Map.get(user, "username") || ""

    """
    #{t("welcome_greeting", name: name)}
    ===================================

    #{t("welcome_body")}

    Get started at https://zeny.es

    — #{t("email_signature")}
    """
  end

  defp password_reset_text(_user, url) do
    """
    #{t("password_reset_subject")}
    ========================

    #{t("password_reset_body")}

    #{t("password_reset_cta")}: #{url}

    #{t("password_reset_expiry", hours: "1")}

    — #{t("email_signature")}
    """
  end

  defp invitation_text(company_name, role_label, url) do
    """
    #{t("invitation_subject")} #{company_name}
    ====================================================

    #{t("invitation_body", company_name: company_name, role: role_label)}

    #{t("invitation_cta")}: #{url}

    #{t("invitation_expiry")}

    — #{t("email_signature")}
    """
  end

  defp account_deletion_text(user) do
    name = Map.get(user, :username) || Map.get(user, "username") || ""

    """
    #{t("account_deletion_subject")}
    ===================================

    #{t("account_deletion_greeting", name: name)}

    #{t("account_deletion_body")}

    — #{t("email_signature")}
    """
  end

  defp data_export_ready_text(download_url) do
    """
    #{t("data_export_ready_subject")}
    ===================================

    #{t("data_export_ready_body")}

    #{t("data_export_ready_cta")}: #{download_url}

    #{t("data_export_ready_expiry", hours: "48")}

    — #{t("email_signature")}
    """
  end

  # ---------------------------------------------------------------------------
  # HTML bodies (inline CSS only)
  # ---------------------------------------------------------------------------

  defp welcome_html(user) do
    name = Map.get(user, :username) || Map.get(user, "username") || ""

    content = """
    <h1 style="font-size:24px;font-weight:700;color:#FFFFFF;margin:0 0 16px;">
      #{t("welcome_greeting", name: name)}
    </h1>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 16px;">
      #{t("welcome_body")}
    </p>
    <a href="https://zeny.es"
       style="display:inline-block;padding:12px 24px;background-color:#7B2FBE;color:#FFFFFF;text-decoration:none;border-radius:6px;font-size:16px;font-weight:600;">
      Get Started
    </a>
    <hr style="border:none;border-top:1px solid #1F1F2E;margin:32px 0;" />
    <p style="font-size:14px;line-height:1.6;color:#A0A0B8;margin:0;">
      #{t("unsubscribe_footer")}
    </p>
    """

    html_layout(content, unsubscribe_url_for(user))
  end

  defp password_reset_html(_user, url) do
    content = """
    <h1 style="font-size:24px;font-weight:700;color:#FFFFFF;margin:0 0 16px;">
      #{t("password_reset_subject")}
    </h1>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 16px;">
      #{t("password_reset_body")}
      #{t("password_reset_expiry", hours: "1")}
    </p>
    <a href="#{url}"
       style="display:inline-block;padding:12px 24px;background-color:#7B2FBE;color:#FFFFFF;text-decoration:none;border-radius:6px;font-size:16px;font-weight:600;margin:8px 0 24px;">
      #{t("password_reset_cta")}
    </a>
    <p style="font-size:13px;line-height:1.6;color:#A0A0B8;word-break:break-all;margin:0 0 16px;">
      #{url}
    </p>
    """

    html_layout(content, nil)
  end

  defp invitation_html(company_name, role_label, url) do
    content = """
    <h1 style="font-size:24px;font-weight:700;color:#FFFFFF;margin:0 0 16px;">
      #{t("invitation_subject")} #{company_name}
    </h1>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 16px;">
      #{t("invitation_body", company_name: company_name, role: role_label)}
    </p>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 24px;">
      #{t("invitation_expiry")}
    </p>
    <a href="#{url}"
       style="display:inline-block;padding:12px 24px;background-color:#7B2FBE;color:#FFFFFF;text-decoration:none;border-radius:6px;font-size:16px;font-weight:600;margin:8px 0 24px;">
      #{t("invitation_cta")}
    </a>
    <p style="font-size:13px;line-height:1.6;color:#A0A0B8;word-break:break-all;margin:0 0 16px;">
      #{url}
    </p>
    """

    html_layout(content, nil)
  end

  defp account_deletion_html(user) do
    name = Map.get(user, :username) || Map.get(user, "username") || ""

    content = """
    <h1 style="font-size:24px;font-weight:700;color:#FFFFFF;margin:0 0 16px;">
      #{t("account_deletion_subject")}
    </h1>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 16px;">
      #{t("account_deletion_greeting", name: name)}
    </p>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 16px;">
      #{t("account_deletion_body")}
    </p>
    """

    html_layout(content, nil)
  end

  defp data_export_ready_html(download_url) do
    content = """
    <h1 style="font-size:24px;font-weight:700;color:#FFFFFF;margin:0 0 16px;">
      #{t("data_export_ready_subject")}
    </h1>
    <p style="font-size:16px;line-height:1.6;color:#A0A0B8;margin:0 0 16px;">
      #{t("data_export_ready_body")}
    </p>
    <a href="#{download_url}"
       style="display:inline-block;padding:12px 24px;background-color:#7B2FBE;color:#FFFFFF;text-decoration:none;border-radius:6px;font-size:16px;font-weight:600;margin:8px 0 24px;">
      #{t("data_export_ready_cta")}
    </a>
    <p style="font-size:14px;line-height:1.6;color:#A0A0B8;margin:0 0 16px;">
      #{t("data_export_ready_expiry", hours: "48")}
    </p>
    """

    html_layout(content, nil)
  end

  # ---------------------------------------------------------------------------
  # Shared HTML layout (inline CSS, max-width 600px)
  # ---------------------------------------------------------------------------

  defp html_layout(content, unsubscribe_url) do
    year = Date.utc_today().year
    locale = Gettext.get_locale(ZenyWeb.Gettext)
    lang_attr = if locale in ["es", "en"], do: locale, else: "es"

    """
    <!DOCTYPE html>
    <html lang="#{lang_attr}">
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
                  <p style="margin:0 0 8px;">© #{year} ZENY. #{t("email_signature")}</p>
                  <p style="margin:0 0 8px;">
                    <a href="mailto:support@zeny.es"
                       style="color:#A0A0B8;text-decoration:underline;">support@zeny.es</a>
                  </p>
                  #{if unsubscribe_url do
                    "<p style=\"margin:0;\"><a href=\"#{unsubscribe_url}\" style=\"color:#A0A0B8;text-decoration:underline;\">#{t("unsubscribe_footer")}</a></p>"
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
