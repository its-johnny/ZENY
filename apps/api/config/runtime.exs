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

  config :zeny, ZenyWeb.Endpoint,
    url: [host: host, port: 443, scheme: "https"],
    http: [
      # Enable IPv6 and bind on all interfaces.
      # Set it to  {0, 0, 0, 0, 0, 0, 0, 1} for local network only access.
      ip: {0, 0, 0, 0, 0, 0, 0, 0},
      port: port
    ],
    secret_key_base: secret_key_base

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
