defmodule Zeny.Email.Layout do
  @moduledoc """
  Shared HTML email layout helpers for ZENY branded emails.

  Brand palette:
  - Primary purple:  #7B2FBE
  - Violet:          #C026D3
  - Magenta:         #E040FB
  - Dark background: #0A0A0F
  """

  @doc """
  Wraps `content_html` in the standard ZENY email shell.

  `opts` may include:
  - `:unsubscribe_url` — when present, an unsubscribe link is added to the footer.
  """
  @spec wrap(String.t(), keyword()) :: String.t()
  def wrap(content_html, opts \\ []) do
    unsubscribe_url = Keyword.get(opts, :unsubscribe_url)

    """
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>ZENY</title>
      <style>
        body {
          margin: 0;
          padding: 0;
          background-color: #0A0A0F;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          color: #E5E7EB;
        }
        .wrapper {
          max-width: 600px;
          margin: 0 auto;
          padding: 40px 20px;
        }
        .header {
          text-align: center;
          padding-bottom: 32px;
          border-bottom: 1px solid #1F1F2E;
        }
        .logo {
          font-size: 28px;
          font-weight: 800;
          background: linear-gradient(135deg, #7B2FBE, #C026D3, #E040FB);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          letter-spacing: -0.5px;
        }
        .content {
          padding: 40px 0;
        }
        h1 {
          font-size: 24px;
          font-weight: 700;
          color: #F9FAFB;
          margin: 0 0 16px;
        }
        p {
          font-size: 16px;
          line-height: 1.6;
          color: #D1D5DB;
          margin: 0 0 16px;
        }
        .btn {
          display: inline-block;
          padding: 14px 28px;
          background: linear-gradient(135deg, #7B2FBE, #C026D3);
          color: #FFFFFF !important;
          text-decoration: none;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          margin: 8px 0 24px;
        }
        .url-fallback {
          font-size: 13px;
          color: #9CA3AF;
          word-break: break-all;
        }
        .divider {
          border: none;
          border-top: 1px solid #1F1F2E;
          margin: 32px 0;
        }
        .footer {
          text-align: center;
          font-size: 13px;
          color: #6B7280;
          padding-top: 24px;
          border-top: 1px solid #1F1F2E;
        }
        .footer a {
          color: #9CA3AF;
          text-decoration: underline;
        }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <div class="logo">ZENY</div>
        </div>
        <div class="content">
          #{content_html}
        </div>
        #{footer_html(unsubscribe_url)}
      </div>
    </body>
    </html>
    """
  end

  defp footer_html(nil) do
    """
    <div class="footer">
      <p>© #{current_year()} ZENY. All rights reserved.</p>
      <p>
        <a href="https://zeny.es/privacy">Privacy Policy</a> ·
        <a href="https://zeny.es/terms">Terms of Service</a>
      </p>
    </div>
    """
  end

  defp footer_html(unsubscribe_url) do
    """
    <div class="footer">
      <p>© #{current_year()} ZENY. All rights reserved.</p>
      <p>
        <a href="https://zeny.es/privacy">Privacy Policy</a> ·
        <a href="https://zeny.es/terms">Terms of Service</a>
      </p>
      <p>
        Don't want to receive these emails?
        <a href="#{unsubscribe_url}">Unsubscribe</a>
      </p>
    </div>
    """
  end

  defp current_year do
    Date.utc_today().year
  end
end
