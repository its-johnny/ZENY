defmodule ZenyWeb.Router do
  use ZenyWeb, :router

  pipeline :api do
    plug :accepts, ["json"]
    plug ZenyWeb.Plugs.BotDetection
    plug ZenyWeb.Plugs.SentryContext
  end

  pipeline :graphql do
    plug :accepts, ["json"]
    plug ZenyWeb.Plugs.BotDetection
    plug ZenyWeb.Plugs.SentryContext
    plug ZenyWeb.Plugs.RequestValidator
    plug ZenyWeb.Plugs.SuspiciousActivityMonitor
    plug ZenyWeb.Plugs.Idempotency
    plug ZenyWeb.Plugs.GraphQLContext
    plug ZenyWeb.Plugs.Locale

    plug ZenyWeb.Plugs.RateLimit,
      limit: 100,
      authenticated_limit: 1000,
      superadmin_limit: 5000,
      window: 60_000,
      bucket: "general"
  end

  pipeline :graphiql do
    plug :accepts, ["html", "json"]
    plug ZenyWeb.Plugs.SentryContext
    plug ZenyWeb.Plugs.GraphQLContext
    plug ZenyWeb.Plugs.Locale
  end

  pipeline :docs do
    plug :accepts, ["html", "json", "text"]
    plug ZenyWeb.Plugs.SentryContext
  end

  # Auth endpoints: 5 requests per 15 minutes (unauthenticated only)
  pipeline :rate_limit_auth do
    plug ZenyWeb.Plugs.RateLimit,
      limit: 5,
      authenticated_limit: 5,
      superadmin_limit: 5,
      window: 900_000,
      bucket: "auth"
  end

  # Infrastructure endpoints — no bot detection, no rate limiting
  # These are called by Prometheus, load balancers, and health checkers
  pipeline :infra do
    plug :accepts, ["json", "text"]
    plug ZenyWeb.Plugs.SentryContext
  end

  # Health check endpoint (no authentication required)
  scope "/", ZenyWeb do
    pipe_through :infra

    get "/health", HealthController, :index
    get "/metrics", MetricsController, :index
    get "/unsubscribe", UnsubscribeController, :unsubscribe
  end

  # GraphQL API
  scope "/graphql" do
    pipe_through :graphql

    forward "/", Absinthe.Plug,
      schema: ZenyWeb.Schema,
      json_codec: Jason,
      pipeline: {ZenyWeb.Schema, :pipeline}
  end

  # GraphiQL interface (development/test only)
  if Application.compile_env(:zeny, :dev_routes) do
    scope "/graphiql" do
      pipe_through :graphiql

      forward "/", Absinthe.Plug.GraphiQL,
        schema: ZenyWeb.Schema,
        interface: :simple,
        json_codec: Jason
    end

    scope "/docs", ZenyWeb do
      pipe_through :docs

      get "/", DocsController, :index
      get "/openapi.json", DocsController, :openapi
      get "/graphql.json", DocsController, :graphql
      get "/graphql.sdl", DocsController, :graphql_sdl
    end
  end

  # OAuth2 callbacks — Ueberauth handles the redirect and callback phases
  # Rate limited: 5 requests per 15 minutes to prevent brute-force attacks
  scope "/auth", ZenyWeb do
    pipe_through [:api, :rate_limit_auth]

    get "/:provider", OAuthController, :request
    get "/:provider/callback", OAuthController, :callback
    # Apple Sign-In uses POST for its callback
    post "/:provider/callback", OAuthController, :callback
  end

  # REST API for webhooks
  scope "/api/v1", ZenyWeb do
    pipe_through :api

    post "/webhooks/stripe", WebhookController, :stripe
    post "/webhooks/redsys", WebhookController, :redsys
    post "/webhooks/paypal", WebhookController, :paypal
    post "/webhooks/revolut", WebhookController, :revolut
    post "/webhooks/google-pay", WebhookController, :google_pay
    post "/webhooks/apple-pay", WebhookController, :apple_pay
  end

  # Scanner REST API — uses X-Scanner-Token header, no JWT
  scope "/api/scanner", ZenyWeb do
    pipe_through :api

    post "/activate", ScannerController, :activate
    post "/verify", ScannerController, :verify
    post "/sync", ScannerController, :sync
    get "/cache/refresh", ScannerController, :cache_refresh
  end

  # Enable LiveDashboard in development
  if Application.compile_env(:zeny, :dev_routes) do
    import Phoenix.LiveDashboard.Router

    scope "/dev" do
      pipe_through [:fetch_session, :protect_from_forgery]

      live_dashboard "/dashboard", metrics: ZenyWeb.Telemetry
      forward "/mailbox", Plug.Swoosh.MailboxPreview
    end
  end
end
