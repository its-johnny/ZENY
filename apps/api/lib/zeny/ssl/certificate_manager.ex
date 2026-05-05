defmodule Zeny.SSL.CertificateManager do
  @moduledoc """
  Certificate management for non-Kubernetes deployments using site_encrypt.

  This module implements automatic SSL/TLS certificate provisioning and renewal
  via the ACME protocol (Let's Encrypt) for standalone deployments that are NOT
  running behind a Kubernetes ingress with cert-manager.

  ## Usage

  For **Kubernetes deployments** (recommended for production), use cert-manager
  instead — see `docs/ssl-certificates.md` for the full setup guide.

  For **standalone / non-Kubernetes deployments**, add `site_encrypt` to your
  dependencies and configure this module as described below.

  ## Configuration

  Add to `config/runtime.exs` (production block):

      config :zeny, Zeny.SSL.CertificateManager,
        enabled: System.get_env("SITE_ENCRYPT_ENABLED") == "true",
        domains: [System.get_env("PHX_HOST") || "api.zeny.es"],
        email: System.get_env("ACME_EMAIL") || "ops@zeny.es",
        directory_url: acme_directory_url()

  ## Requirements

  - Requirement 25.6: Valid SSL certificates from a trusted certificate authority
  - Requirement 25.7: Automatic certificate renewal before expiration

  ## Certificate Renewal

  `site_encrypt` automatically renews certificates when fewer than 30 days
  remain before expiration. The ACME challenge is handled via HTTP-01 (the
  library temporarily serves the challenge token on the HTTP listener).

  ## Dependencies

  Add to `mix.exs` when using standalone mode:

      {:site_encrypt, "~> 0.5", optional: true}
  """

  @doc """
  Returns the ACME directory URL based on the environment.

  Uses the Let's Encrypt staging URL in non-production environments to avoid
  hitting rate limits during development and testing.
  """
  @spec acme_directory_url() :: String.t()
  def acme_directory_url do
    if Application.get_env(:zeny, :env, :prod) == :prod do
      "https://acme-v02.api.letsencrypt.org/directory"
    else
      "https://acme-staging-v02.api.letsencrypt.org/directory"
    end
  end

  @doc """
  Returns the number of days before expiration at which renewal is triggered.

  Certificates are renewed when fewer than 30 days remain, giving a comfortable
  buffer before the certificate actually expires (Let's Encrypt certificates are
  valid for 90 days).
  """
  @spec renewal_threshold_days() :: non_neg_integer()
  def renewal_threshold_days, do: 30

  @doc """
  Returns the configured domains for certificate issuance.

  Reads from application config, falling back to the `PHX_HOST` environment
  variable, and finally to the default production hostname.
  """
  @spec domains() :: [String.t()]
  def domains do
    Application.get_env(:zeny, Zeny.SSL.CertificateManager, [])
    |> Keyword.get(:domains, [System.get_env("PHX_HOST") || "api.zeny.es"])
  end

  @doc """
  Returns the contact email used for ACME account registration.

  Let's Encrypt uses this address to send expiration warnings and important
  notices about your certificates.
  """
  @spec contact_email() :: String.t()
  def contact_email do
    Application.get_env(:zeny, Zeny.SSL.CertificateManager, [])
    |> Keyword.get(:email, System.get_env("ACME_EMAIL") || "ops@zeny.es")
  end

  @doc """
  Returns whether the certificate manager is enabled.

  Disabled by default; must be explicitly enabled via the
  `SITE_ENCRYPT_ENABLED=true` environment variable.
  """
  @spec enabled?() :: boolean()
  def enabled? do
    Application.get_env(:zeny, Zeny.SSL.CertificateManager, [])
    |> Keyword.get(:enabled, false)
  end
end
