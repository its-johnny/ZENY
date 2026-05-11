import Config

# Configure your database
#
# The MIX_TEST_PARTITION environment variable can be used
# to provide built-in test partitioning in CI environment.
# Run `mix help test` for more information.
config :zeny, Zeny.Repo,
  url: System.get_env("DATABASE_URL"),
  username: System.get_env("DATABASE_USER") || "postgres",
  password: System.get_env("DATABASE_PASSWORD") || "postgres",
  hostname: System.get_env("DATABASE_HOST") || "localhost",
  database: "zeny_test#{System.get_env("MIX_TEST_PARTITION")}",
  pool: Ecto.Adapters.SQL.Sandbox,
  pool_size: String.to_integer(System.get_env("DATABASE_POOL_SIZE") || "30")

# We don't run a server during test. If one is required,
# you can enable the server option below.
config :zeny, ZenyWeb.Endpoint,
  http: [ip: {127, 0, 0, 1}, port: 4002],
  secret_key_base: "test_secret_key_base_at_least_64_bytes_long_for_testing_purposes_only",
  server: false,
  # Disable Phoenix's built-in Plug.SSL (force_ssl) in tests so that
  # conn/2 test helpers using plain HTTP scheme don't get redirected.
  # Requirement 25.1 is covered by ZenyWeb.Plugs.ForceSSLTest instead.
  force_ssl: false

# Disable the custom ForceSSL plug in tests — plain HTTP connections used by
# Plug.Test helpers must not be redirected to HTTPS (Requirement 25.1).
config :zeny, :force_ssl, false

# Override web_url and api_url for tests
config :zeny,
  web_url: "http://localhost:3000",
  api_url: "http://localhost:4000"

# Enable dev-only routes in tests so /graphiql can be covered without
# exposing it in production.
config :zeny, dev_routes: true

# Print only warnings and errors during test
config :logger, level: :warning

# Initialize plugs at runtime for faster test compilation
config :phoenix, :plug_init_mode, :runtime

# Disable swoosh api client as it is only required for production adapters
config :swoosh, :api_client, false

# Use the test adapter so emails can be asserted in tests
config :zeny, Zeny.Mailer, adapter: Swoosh.Adapters.Test

# Configure bcrypt to use faster hashing for tests
config :bcrypt_elixir, :log_rounds, 4

# Disable Oban queues in test
config :zeny, Oban, testing: :disabled

# Configure Meilisearch for test — uses Docker default key
config :zeny, :meilisearch,
  url: System.get_env("MEILISEARCH_URL") || "http://localhost:7700",
  api_key: System.get_env("MEILISEARCH_API_KEY") || "masterKey"

# Configure Redis for test
config :zeny, :redis,
  host: System.get_env("REDIS_HOST") || "localhost",
  port: String.to_integer(System.get_env("REDIS_PORT") || "6379"),
  database: String.to_integer(System.get_env("REDIS_TEST_DATABASE") || "1")

# Disable GraphQL introspection in test
config :zeny, ZenyWeb.Schema,
  introspection_enabled: false

# Configure storage for test — fake bucket/CDN, no real S3 calls
config :zeny, :storage,
  bucket: "zeny-test",
  cdn_url: "https://cdn.test.zeny.es"

config :ex_aws,
  access_key_id: "test_access_key",
  secret_access_key: "test_secret_key",
  region: "us-east-1"

config :ex_aws, :s3,
  scheme: "http://",
  host: "localhost",
  port: 4566,
  region: "us-east-1"

# Configure Twilio for test — no real credentials, uses test magic number
config :zeny, :twilio,
  account_sid: nil,
  auth_token: nil,
  from_number: "+15005550006"

# Use the in-memory ETS rate limiter in tests (no Redis required)
config :zeny, :rate_limiter_module, Zeny.TestRateLimiter

# Disable Sentry in test — errors are logged locally instead
config :zeny, :sentry_enabled, false
config :sentry, dsn: nil
