import Config

# Configure your database
config :zeny, Zeny.Repo,
  username: System.get_env("DATABASE_USER") || "postgres",
  password: System.get_env("DATABASE_PASSWORD") || "postgres",
  hostname: System.get_env("DATABASE_HOST") || "localhost",
  database: System.get_env("DATABASE_NAME") || "zeny_dev",
  stacktrace: true,
  show_sensitive_data_on_connection_error: true,
  pool_size: String.to_integer(System.get_env("DATABASE_POOL_SIZE") || "10"),
  # Enable query logging in development for security review (Requirement 22.6).
  # All SQL statements (including parameterized values) are printed to the console
  # so developers can verify that user input is never interpolated into query text.
  log: :debug

# For development, we disable any cache and enable
# debugging and code reloading.
config :zeny, ZenyWeb.Endpoint,
  # Binding to loopback ipv4 address prevents access from other machines.
  # Change to `ip: {0, 0, 0, 0}` to allow access from other machines.
  http: [ip: {0, 0, 0, 0}, port: String.to_integer(System.get_env("API_PORT") || "4000")],
  check_origin: false,
  code_reloader: true,
  debug_errors: true,
  secret_key_base: System.get_env("SECRET_KEY_BASE") || "dev_secret_key_base_at_least_64_bytes_long_for_development_only",
  watchers: []

# Enable dev routes for dashboard and mailbox
config :zeny, dev_routes: true

# Enable DEMO checkout in development so the purchase flow works end-to-end
# without Stripe. Set DEMO_MODE=false explicitly to test the real Stripe path.
config :zeny, :demo_mode, System.get_env("DEMO_MODE") != "false"

# Do not include metadata nor timestamps in development logs
config :logger, :console, format: "[$level] $message\n"

# Set a higher stacktrace during development. Avoid configuring such
# in production as building large stacktraces may be expensive.
config :phoenix, :stacktrace_depth, 20

# Initialize plugs at runtime for faster development compilation
config :phoenix, :plug_init_mode, :runtime

# Disable swoosh api client as it is only required for production adapters.
config :swoosh, :api_client, false

# Configure Swoosh to use Mailhog for development
config :zeny, Zeny.Mailer,
  adapter: Swoosh.Adapters.SMTP,
  relay: System.get_env("SMTP_HOST") || "localhost",
  port: String.to_integer(System.get_env("SMTP_PORT") || "1025"),
  username: System.get_env("SMTP_USERNAME"),
  password: System.get_env("SMTP_PASSWORD"),
  tls: :never,
  auth: :never

# Enable GraphQL introspection in development
config :zeny, ZenyWeb.Schema,
  introspection_enabled: true

# Configure Redis for development
config :zeny, :redis,
  host: System.get_env("REDIS_HOST") || "localhost",
  port: String.to_integer(System.get_env("REDIS_PORT") || "6379"),
  database: String.to_integer(System.get_env("REDIS_DATABASE") || "0")

# Configure Meilisearch for development
config :zeny, :meilisearch,
  url: System.get_env("MEILISEARCH_URL") || "http://localhost:7700",
  api_key: System.get_env("MEILISEARCH_API_KEY") || "masterKey"

# Disable Sentry in development — errors are logged locally instead
config :zeny, :sentry_enabled, false
config :sentry, dsn: nil
