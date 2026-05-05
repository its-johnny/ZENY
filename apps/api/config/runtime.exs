import Config

# config/runtime.exs is executed for all environments, including
# during releases. It is executed after compilation and before the
# system starts, so it is typically used to load production configuration
# and secrets from environment variables or elsewhere. Do not define
# any compile-time configuration in here, as it won't be applied.

if config_env() == :prod do
  database_url =
    System.get_env("DATABASE_URL") ||
      raise """
      environment variable DATABASE_URL is missing.
      For example: ecto://USER:PASS@HOST/DATABASE
      """

  maybe_ipv6 = if System.get_env("ECTO_IPV6") in ~w(true 1), do: [:inet6], else: []

  config :zeny, Zeny.Repo,
    url: database_url,
    pool_size: String.to_integer(System.get_env("DATABASE_POOL_SIZE") || "10"),
    socket_options: maybe_ipv6

  # The secret key base is used to sign/encrypt cookies and other secrets.
  # A default value is used in config/dev.exs and config/test.exs but you
  # want to use a different value for prod and you most likely don't want
  # to check this value into version control, so we use an environment
  # variable instead.
  secret_key_base =
    System.get_env("SECRET_KEY_BASE") ||
      raise """
      environment variable SECRET_KEY_BASE is missing.
      You can generate one by calling: mix phx.gen.secret
      """

  host = System.get_env("PHX_HOST") || "api.zeny.es"
  port = String.to_integer(System.get_env("API_PORT") || "4000")

  config :zeny, :dns_cluster_query, System.get_env("DNS_CLUSTER_QUERY")

  # SSL/TLS certificate paths (Requirement 25.6, 25.7)
  # In Kubernetes: cert-manager mounts certificates to /etc/ssl/certs/
  # In standalone: provide paths via environment variables
  ssl_cert_path = System.get_env("SSL_CERT_PATH")
  ssl_key_path = System.get_env("SSL_KEY_PATH")
  ssl_ca_cert_path = System.get_env("SSL_CA_CERT_PATH")

  # Strong cipher suites for TLS 1.2 and 1.3 (Requirement 25.4, 25.5)
  # Excludes weak ciphers: RC4, DES, 3DES, MD5-based, NULL, EXPORT
  # Uses only AEAD ciphers (GCM, CHACHA20_POLY1305) for TLS 1.2
  cipher_suites =
    [
      # TLS 1.3 cipher suites (preferred)
      %{cipher: :aes_256_gcm, key_exchange: :any, mac: :aead, prf: :sha384},
      %{cipher: :aes_128_gcm, key_exchange: :any, mac: :aead, prf: :sha256},
      %{cipher: :chacha20_poly1305, key_exchange: :any, mac: :aead, prf: :sha256},
      # TLS 1.2 cipher suites (strong AEAD only)
      %{cipher: :aes_256_gcm, key_exchange: :ecdhe_rsa, mac: :aead, prf: :sha384},
      %{cipher: :aes_128_gcm, key_exchange: :ecdhe_rsa, mac: :aead, prf: :sha256},
      %{cipher: :aes_256_gcm, key_exchange: :ecdhe_ecdsa, mac: :aead, prf: :sha384},
      %{cipher: :aes_128_gcm, key_exchange: :ecdhe_ecdsa, mac: :aead, prf: :sha256},
      %{cipher: :chacha20_poly1305, key_exchange: :ecdhe_rsa, mac: :aead, prf: :sha256},
      %{cipher: :chacha20_poly1305, key_exchange: :ecdhe_ecdsa, mac: :aead, prf: :sha256}
    ]

  # Build HTTPS configuration if certificates are provided
  https_config =
    if ssl_cert_path && ssl_key_path do
      base_config = [
        port: 443,
        cipher_suite: :strong,
        otp_app: :zeny,
        keyfile: ssl_key_path,
        certfile: ssl_cert_path,
        versions: [:"tlsv1.2", :"tlsv1.3"],
        ciphers: cipher_suites,
        # Prefer server cipher order for better security
        honor_cipher_order: true,
        # Disable client-initiated renegotiation
        secure_renegotiate: true,
        reuse_sessions: true
      ]

      # Add CA certificate if provided (for certificate chain validation)
      if ssl_ca_cert_path do
        Keyword.put(base_config, :cacertfile, ssl_ca_cert_path)
      else
        base_config
      end
    else
      nil
    end

  # HTTP listener configuration (for health checks and HTTP→HTTPS redirect)
  # Runs on a separate port (default 4001) to allow load balancer health checks
  http_config = [
    ip: {0, 0, 0, 0, 0, 0, 0, 0},
    port: port
  ]

  endpoint_config =
    [
      url: [host: host, port: 443, scheme: "https"],
      http: http_config,
      secret_key_base: secret_key_base
    ]

  # Add HTTPS listener if certificates are configured
  endpoint_config =
    if https_config do
      Keyword.put(endpoint_config, :https, https_config)
    else
      endpoint_config
    end

  config :zeny, ZenyWeb.Endpoint, endpoint_config

  # Configure Guardian JWT keys (RS256)
  # Generate with: openssl genrsa -out private.pem 2048 && openssl rsa -in private.pem -pubout -out public.pem
  config :zeny, :jwt_private_key,
    System.get_env("JWT_PRIVATE_KEY") ||
      raise("environment variable JWT_PRIVATE_KEY is missing.")

  config :zeny, :jwt_public_key,
    System.get_env("JWT_PUBLIC_KEY") ||
      raise("environment variable JWT_PUBLIC_KEY is missing.")

  # Configure Redis
  redis_url = System.get_env("REDIS_URL") || "redis://localhost:6379/0"

  config :zeny, :redis,
    url: redis_url,
    pool_size: String.to_integer(System.get_env("REDIS_POOL_SIZE") || "5")

  # Configure email adapter
  #
  # Default: generic SMTP (works with any SMTP relay, e.g. Mailgun, Postmark, etc.)
  config :zeny, Zeny.Mailer,
    adapter: Swoosh.Adapters.SMTP,
    relay: System.get_env("SMTP_HOST"),
    port: String.to_integer(System.get_env("SMTP_PORT") || "587"),
    username: System.get_env("SMTP_USERNAME"),
    password: System.get_env("SMTP_PASSWORD"),
    ssl: true,
    tls: :always,
    auth: :always,
    retries: 2

  # Alternative: SendGrid
  # Requires adding {:swoosh, "~> 1.14"} (already present) — no extra dep needed.
  # Set the SENDGRID_API_KEY environment variable.
  #
  # config :zeny, Zeny.Mailer,
  #   adapter: Swoosh.Adapters.Sendgrid,
  #   api_key: System.get_env("SENDGRID_API_KEY")

  # Alternative: AWS SES (SMTP interface)
  # Uses the standard SMTP adapter pointed at the SES SMTP endpoint.
  # Set SMTP_HOST to "email-smtp.<region>.amazonaws.com", SMTP_PORT to "587",
  # and SMTP_USERNAME / SMTP_PASSWORD to your SES SMTP credentials.
  #
  # config :zeny, Zeny.Mailer,
  #   adapter: Swoosh.Adapters.SMTP,
  #   relay: System.get_env("SMTP_HOST"),          # e.g. "email-smtp.eu-west-1.amazonaws.com"
  #   port: String.to_integer(System.get_env("SMTP_PORT") || "587"),
  #   username: System.get_env("SMTP_USERNAME"),   # SES SMTP access key ID
  #   password: System.get_env("SMTP_PASSWORD"),   # SES SMTP secret access key
  #   ssl: false,
  #   tls: :always,
  #   auth: :always,
  #   retries: 2

  # Configure S3
  config :ex_aws,
    access_key_id: System.get_env("S3_ACCESS_KEY_ID"),
    secret_access_key: System.get_env("S3_SECRET_ACCESS_KEY"),
    region: System.get_env("S3_REGION") || "eu-west-1"

  # Configure OAuth providers
  config :ueberauth, Ueberauth.Strategy.Google.OAuth,
    client_id: System.get_env("GOOGLE_CLIENT_ID"),
    client_secret: System.get_env("GOOGLE_CLIENT_SECRET")

  config :ueberauth, Ueberauth.Strategy.Apple.OAuth,
    client_id: System.get_env("APPLE_CLIENT_ID"),
    team_id: System.get_env("APPLE_TEAM_ID"),
    key_id: System.get_env("APPLE_KEY_ID"),
    private_key_path: System.get_env("APPLE_PRIVATE_KEY_PATH")

  # Configure Twilio for SMS
  config :zeny, :twilio,
    account_sid: System.get_env("TWILIO_ACCOUNT_SID"),
    auth_token: System.get_env("TWILIO_AUTH_TOKEN"),
    from_number: System.get_env("TWILIO_PHONE_NUMBER") || "+15005550006"
end

# Secrets management backend configuration (all environments)
# Controls where Zeny.Secrets fetches secrets from at runtime.
# See apps/api/docs/secrets.md for full documentation.
config :zeny, :secrets,
  backend: System.get_env("SECRETS_BACKEND") || "env",
  aws_region: System.get_env("AWS_REGION") || "eu-west-1",
  aws_secrets_prefix: System.get_env("AWS_SECRETS_PREFIX") || "zeny/",
  vault_url: System.get_env("VAULT_URL"),
  vault_token: System.get_env("VAULT_TOKEN"),
  vault_path: System.get_env("VAULT_PATH") || "secret/zeny",
  cache_ttl_seconds: String.to_integer(System.get_env("SECRETS_CACHE_TTL") || "300")
