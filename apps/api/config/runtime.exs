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
    queue_target: String.to_integer(System.get_env("DATABASE_QUEUE_TARGET") || "50"),
    queue_interval: String.to_integer(System.get_env("DATABASE_QUEUE_INTERVAL") || "1000"),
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

  # ---------------------------------------------------------------------------
  # Centralized logging service (Requirement 53.4, 53.7)
  # ---------------------------------------------------------------------------
  # ZENY supports three logging backends selectable via LOG_BACKEND env var:
  #   "datadog"   – ships logs to Datadog Agent (DD_AGENT_HOST / DD_API_KEY)
  #   "newrelic"  – ships logs to New Relic via OTLP (NEW_RELIC_LICENSE_KEY)
  #   "cloudwatch"– ships logs to AWS CloudWatch Logs (LOG_GROUP / LOG_STREAM)
  #   "stdout"    – default: JSON to stdout, consumed by the container runtime
  #
  # In all cases the JSON formatter (Zeny.LogFormatter) is used so that the
  # log shipper receives structured data.  Log retention (≥ 90 days) is
  # configured in the logging service itself:
  #   - Datadog:    set index retention to 90+ days in the Datadog UI
  #   - New Relic:  set data retention to 90+ days in the NR account settings
  #   - CloudWatch: set log group retention policy to 90+ days via AWS console
  #                 or IaC (e.g. `aws logs put-retention-policy --retention-in-days 90`)
  #
  # The application emits structured JSON to stdout; the container/pod log
  # driver (Fluentd, Fluent Bit, Datadog Agent, etc.) is responsible for
  # forwarding and retention enforcement.
  config :zeny, :logging,
    backend: System.get_env("LOG_BACKEND") || "stdout",
    datadog_host: System.get_env("DD_AGENT_HOST") || "localhost",
    datadog_port: String.to_integer(System.get_env("DD_AGENT_PORT") || "10518"),
    newrelic_license_key: System.get_env("NEW_RELIC_LICENSE_KEY"),
    cloudwatch_log_group: System.get_env("LOG_GROUP") || "/zeny/api",
    cloudwatch_log_stream: System.get_env("LOG_STREAM") || "api",
    # Minimum retention in days — used for documentation and alerting only;
    # actual enforcement is done in the logging service.
    min_retention_days: 90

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

  # ---------------------------------------------------------------------------
  # Stripe & scanner secrets — REQUIRED in production
  # ---------------------------------------------------------------------------
  # Fail fast if these are not set. Falling back to dev placeholders in
  # production would make the system silently insecure.
  # STRIPE_MOCK_MODE=true bypasses real Stripe calls (for staging demos only).
  config :zeny,
    stripe_secret_key:
      System.get_env("STRIPE_SECRET_KEY") ||
        raise("environment variable STRIPE_SECRET_KEY is missing."),
    stripe_webhook_secret:
      System.get_env("STRIPE_WEBHOOK_SECRET") ||
        raise("environment variable STRIPE_WEBHOOK_SECRET is missing."),
    stripe_publishable_key: System.get_env("STRIPE_PUBLISHABLE_KEY") || "",
    stripe_mock_mode: System.get_env("STRIPE_MOCK_MODE") == "true",
    scanner_token_salt:
      System.get_env("SCANNER_TOKEN_SALT") ||
        raise("environment variable SCANNER_TOKEN_SALT is missing."),
    scanner_pepper:
      System.get_env("SCANNER_PEPPER") ||
        raise("environment variable SCANNER_PEPPER is missing.")

  scanner_master_key_b64 =
    System.get_env("SCANNER_CACHE_MASTER_KEY") ||
      raise("environment variable SCANNER_CACHE_MASTER_KEY is missing. " <>
            "Generate with: openssl rand -base64 32")

  scanner_master_key =
    case Base.decode64(scanner_master_key_b64) do
      {:ok, bin} when byte_size(bin) == 32 -> bin
      _ -> raise("SCANNER_CACHE_MASTER_KEY must be Base64-encoded 32 bytes (256 bits).")
    end

  config :zeny, :scanner_cache_master_key, scanner_master_key

  # ---------------------------------------------------------------------------
  # Sentry error tracking — runtime config for staging/production (Req 20.6)
  # ---------------------------------------------------------------------------
  sentry_dsn = System.get_env("SENTRY_DSN")
  sentry_env = System.get_env("SENTRY_ENVIRONMENT") || "production"

  if sentry_dsn && sentry_dsn != "" do
    config :sentry,
      dsn: sentry_dsn,
      environment_name: String.to_atom(sentry_env),
      enable_source_code_context: true,
      root_source_code_paths: [File.cwd!()],
      tags: %{
        app: "zeny-api",
        app_version: Application.spec(:zeny, :vsn) |> to_string()
      },
      included_environments: [:prod, :staging, :production]

    config :zeny, :sentry_enabled, true
  else
    config :zeny, :sentry_enabled, false
  end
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

# ---------------------------------------------------------------------------
# OpenTelemetry distributed tracing — runtime config (Requirements: 53.5, 74.7)
# ---------------------------------------------------------------------------
# Override the OTLP endpoint and sampler from environment variables so that
# each deployment environment can point to its own collector (Jaeger, Tempo, etc.).
#
# OTEL_EXPORTER_OTLP_ENDPOINT — full URL of the OTLP HTTP receiver
#   dev default:  http://localhost:4318  (local Jaeger all-in-one)
#   prod example: http://otel-collector:4318
#
# OTEL_SAMPLER — "always_on" | "always_off" | "traceidratio"
#   dev default:  always_on
#   prod default: always_on (adjust to "traceidratio" with OTEL_SAMPLER_RATIO for high-traffic)
otlp_endpoint =
  System.get_env("OTEL_EXPORTER_OTLP_ENDPOINT") || "http://localhost:4318"

sampler =
  case System.get_env("OTEL_SAMPLER") do
    "always_off" -> {:otel_sampler_always_off, %{}}
    "traceidratio" ->
      ratio = System.get_env("OTEL_SAMPLER_RATIO", "1.0") |> String.to_float()
      {:otel_sampler_trace_id_ratio_based, %{ratio: ratio}}
    _ -> {:otel_sampler_always_on, %{}}
  end

deploy_env = System.get_env("DEPLOYMENT_ENVIRONMENT") || Atom.to_string(config_env())
app_version = System.get_env("APP_VERSION") || "0.1.0"

config :opentelemetry,
  service: [name: "zeny-api", version: app_version],
  resource: [
    {"service.name", "zeny-api"},
    {"service.version", app_version},
    {"deployment.environment", deploy_env}
  ],
  sampler: sampler

config :opentelemetry_exporter,
  otlp_protocol: :http_protobuf,
  otlp_endpoint: otlp_endpoint
