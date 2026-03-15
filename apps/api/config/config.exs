import Config

# General application configuration
config :zeny,
  ecto_repos: [Zeny.Repo],
  generators: [timestamp_type: :utc_datetime]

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
config :logger, :console,
  format: "$time $metadata[$level] $message\n",
  metadata: [:request_id]

# Use Jason for JSON parsing in Phoenix
config :phoenix, :json_library, Jason

# Configure Guardian for JWT authentication
config :zeny, Zeny.Auth.Guardian,
  issuer: "zeny-api",
  ttl: {15, :minutes},
  secret_key: System.get_env("JWT_SECRET") || "default_dev_secret_key_change_in_production"

# Configure Oban for background jobs
config :zeny, Oban,
  repo: Zeny.Repo,
  plugins: [
    {Oban.Plugins.Pruner, max_age: 60 * 60 * 24 * 7},
    {Oban.Plugins.Cron, crontab: []}
  ],
  queues: [
    default: 10,
    emails: 20,
    webhooks: 15,
    notifications: 25,
    images: 10,
    exports: 5
  ]

# Configure Swoosh for email
config :zeny, Zeny.Mailer,
  adapter: Swoosh.Adapters.Local

# Configure Hammer for rate limiting
config :hammer,
  backend: {Hammer.Backend.Redis, [
    expiry_ms: 60_000 * 60 * 2,
    redix_config: [
      host: System.get_env("REDIS_HOST") || "localhost",
      port: String.to_integer(System.get_env("REDIS_PORT") || "6379")
    ]
  ]}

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

# Import environment specific config
import_config "#{config_env()}.exs"
