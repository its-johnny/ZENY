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
       {"0 3 * * *", Zeny.Workers.SessionCleanupWorker}
     ]}
  ],
  queues: [
    default: 10,
    emails: 20,
    sms: 10,
    webhooks: 15,
    notifications: 25,
    images: 10,
    exports: 5
  ]

# Configure Swoosh for email
config :zeny, Zeny.Mailer,
  adapter: Swoosh.Adapters.Local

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

# Import environment specific config
import_config "#{config_env()}.exs"
