import Config

# General application configuration
config :zeny,
  ecto_repos: [Zeny.Repo],
  generators: [timestamp_type: :utc_datetime],
  web_url: System.get_env("WEB_URL") || "https://zeny.es",
  api_url: System.get_env("API_URL") || "https://api.zeny.es"

# ---------------------------------------------------------------------------
# Gettext Internationalization (Requirements: 29.1, 29.3, 29.5)
# ---------------------------------------------------------------------------
# ES (Spanish) is the default locale; EN (English) is the alternative.
config :zeny, ZenyWeb.Gettext,
  default_locale: "es",
  locales: ~w(es en)

# GraphQL query depth and complexity limits (Requirements: 16.2, 16.3, 16.4)
# Override per environment if needed (e.g. higher limits for internal tools)
config :zeny, :graphql_limits,
  max_depth: 10,
  max_complexity: 200

# Configure Elixir to use tzdata for timezone conversions (Requirement 63.1)
config :elixir, :time_zone_database, Tzdata.TimeZoneDatabase

# Configures the endpoint
config :zeny, ZenyWeb.Endpoint,
  url: [host: "localhost"],
  adapter: Bandit.PhoenixAdapter,
  render_errors: [
    formats: [json: ZenyWeb.ErrorJSON],
    layout: false
  ],
  pubsub_server: Zeny.PubSub,
  live_view: [signing_salt: "zeny_secret"]

# Configures Elixir's Logger
# Default: human-readable console output for development.
# Production overrides this to JSON format in config/prod.exs.
config :logger, :console,
  format: "$time $metadata[$level] $message\n",
  metadata: [:request_id, :user_id, :company_id]

# Use Jason for JSON parsing in Phoenix
config :phoenix, :json_library, Jason

# Suppress Tesla deprecated builder warning (transitive dep via ex_aws/swoosh)
config :tesla, disable_deprecated_builder_warning: true

# Configure Guardian for JWT authentication with RS256
# RSA keys are loaded from environment variables (PEM format) or priv/keys/ in dev
config :zeny, Zeny.Auth.Guardian,
  issuer: "zeny-api",
  allowed_algos: ["RS256"],
  ttl: {15, :minutes},
  secret_fetcher: Zeny.Auth.KeyFetcher

# Configure Oban for background jobs
config :zeny, Oban,
  repo: Zeny.Repo,
  plugins: [
    {Oban.Plugins.Pruner, max_age: 60 * 60 * 24 * 7},
    {Oban.Plugins.Cron,
     crontab: [
       # Every 5 minutes: expire pending orders older than 15 minutes and release stock
       {"*/5 * * * *", Zeny.Workers.OrderExpirationWorker},
       # Daily at 2 AM: clean up expired password reset tokens and phone verification codes
       {"0 2 * * *", Zeny.Workers.TokenCleanupWorker},
       # Daily at 3 AM: clean up inactive sessions and enforce session limits
       {"0 3 * * *", Zeny.Workers.SessionCleanupWorker},
       # Weekly on Sunday at 4 AM: database backup
       {"0 4 * * 0", Zeny.Workers.DatabaseBackupWorker}
     ]}
  ],
  queues: [
    default: 10,
    emails: 20,
    sms: 10,
    webhooks: 15,
    notifications: 25,
    images: 10,
    exports: 5,
    search: 5
  ]

# Configure Swoosh for email
config :zeny, Zeny.Mailer,
  adapter: Swoosh.Adapters.Local

# Centralised from-address used by all email workers
config :zeny, :email,
  from_name: "ZENY",
  from_address: "noreply@zeny.es"

# Configure Twilio for SMS (dev/test defaults — no real credentials)
config :zeny, :twilio,
  account_sid: nil,
  auth_token: nil,
  from_number: System.get_env("TWILIO_PHONE_NUMBER") || "+15005550006"

# Configure ExAws for S3
config :ex_aws,
  access_key_id: [{:system, "S3_ACCESS_KEY_ID"}, :instance_role],
  secret_access_key: [{:system, "S3_SECRET_ACCESS_KEY"}, :instance_role],
  region: System.get_env("S3_REGION") || "eu-west-1"

config :ex_aws, :s3,
  scheme: "https://",
  host: System.get_env("S3_ENDPOINT") || "s3.eu-west-1.amazonaws.com",
  region: System.get_env("S3_REGION") || "eu-west-1"

# Configure Meilisearch
config :zeny, :meilisearch,
  url: System.get_env("MEILISEARCH_URL") || "http://localhost:7700",
  api_key: System.get_env("MEILISEARCH_API_KEY") || ""

# Configure Stripe for payments (Requirements: 19.7)
config :zeny,
  stripe_secret_key: System.get_env("STRIPE_SECRET_KEY") || "sk_test_placeholder",
  stripe_webhook_secret: System.get_env("STRIPE_WEBHOOK_SECRET") || "whsec_placeholder",
  stripe_publishable_key: System.get_env("STRIPE_PUBLISHABLE_KEY") || "pk_test_placeholder",
  stripe_mock_mode: System.get_env("STRIPE_MOCK_MODE") == "true"

# DEMO mode: when enabled, purchases skip Stripe entirely and are confirmed via
# the `confirmDemoOrder` GraphQL mutation. Used for live TFG demos so the
# checkout flow never depends on Stripe being reachable.
config :zeny, :demo_mode, System.get_env("DEMO_MODE") == "true"

# Configure scanner crypto (See SCANNER_BEHAVIOUR.md §3, §10)
config :zeny,
  scanner_token_salt: System.get_env("SCANNER_TOKEN_SALT") || "zeny_scanner_salt_dev",
  scanner_pepper: System.get_env("SCANNER_PEPPER") || "zeny_scanner_pepper_dev"

# Configure Ueberauth for OAuth2
config :ueberauth, Ueberauth,
  providers: [
    google: {Ueberauth.Strategy.Google, [default_scope: "email profile"]},
    apple: {Ueberauth.Strategy.Apple, []}
  ]

config :ueberauth, Ueberauth.Strategy.Google.OAuth,
  client_id: System.get_env("GOOGLE_CLIENT_ID"),
  client_secret: System.get_env("GOOGLE_CLIENT_SECRET")

config :ueberauth, Ueberauth.Strategy.Apple.OAuth,
  client_id: System.get_env("APPLE_CLIENT_ID"),
  team_id: System.get_env("APPLE_TEAM_ID"),
  key_id: System.get_env("APPLE_KEY_ID"),
  private_key: System.get_env("APPLE_PRIVATE_KEY")

# ---------------------------------------------------------------------------
# Sentry error tracking (Requirement 20.6)
# ---------------------------------------------------------------------------
# Disabled by default; enabled in prod.exs / runtime.exs for staging and prod.
# The DSN and environment are read from environment variables at runtime.
config :sentry,
  dsn: nil,
  environment_name: config_env(),
  enable_source_code_context: true,
  root_source_code_paths: [File.cwd!()],
  tags: %{app: "zeny-api"}

# ---------------------------------------------------------------------------
# OpenTelemetry distributed tracing (Requirements: 53.5, 74.7)
# ---------------------------------------------------------------------------
# Base configuration — service name and resource attributes.
# The OTLP exporter endpoint and sampler are configured at runtime in
# config/runtime.exs so they can be overridden via environment variables.
config :opentelemetry,
  service: [name: "zeny-api", version: "0.1.0"],
  resource: [
    {"service.name", "zeny-api"},
    {"service.version", "0.1.0"},
    {"deployment.environment", Atom.to_string(config_env())}
  ],
  sampler: {:otel_sampler_always_on, %{}}

config :opentelemetry_exporter,
  otlp_protocol: :http_protobuf,
  otlp_endpoint: "http://localhost:4318"

# Import environment specific config
import_config "#{config_env()}.exs"
