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
  pool_size: String.to_integer(System.get_env("DATABASE_POOL_SIZE") || "10")

# We don't run a server during test. If one is required,
# you can enable the server option below.
config :zeny, ZenyWeb.Endpoint,
  http: [ip: {127, 0, 0, 1}, port: 4002],
  secret_key_base: "test_secret_key_base_at_least_64_bytes_long_for_testing_purposes_only",
  server: false

# Print only warnings and errors during test
config :logger, level: :warning

# Initialize plugs at runtime for faster test compilation
config :phoenix, :plug_init_mode, :runtime

# Disable swoosh api client as it is only required for production adapters
config :swoosh, :api_client, false

# Configure bcrypt to use faster hashing for tests
config :bcrypt_elixir, :log_rounds, 4

# Disable Oban queues in test
config :zeny, Oban, testing: :inline

# Configure Redis for test
config :zeny, :redis,
  host: System.get_env("REDIS_HOST") || "localhost",
  port: String.to_integer(System.get_env("REDIS_PORT") || "6379"),
  database: String.to_integer(System.get_env("REDIS_TEST_DATABASE") || "1")

# Disable GraphQL introspection in test
config :zeny, ZenyWeb.Schema,
  introspection_enabled: false
