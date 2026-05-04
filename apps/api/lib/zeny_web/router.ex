defmodule ZenyWeb.Router do
  use ZenyWeb, :router

  pipeline :api do
    plug :accepts, ["json"]
  end

  pipeline :graphql do
    plug :accepts, ["json"]
    plug ZenyWeb.Plugs.GraphQLContext
  end

  # Health check endpoint (no authentication required)
  scope "/", ZenyWeb do
    pipe_through :api

    get "/health", HealthController, :index
    get "/metrics", MetricsController, :index
    get "/unsubscribe", UnsubscribeController, :unsubscribe
  end

  # GraphQL API
  scope "/graphql" do
    pipe_through :graphql

    forward "/", Absinthe.Plug,
      schema: ZenyWeb.Schema,
      json_codec: Jason
  end

  # GraphiQL interface (development only)
  if Mix.env() == :dev do
    scope "/graphiql" do
      pipe_through :graphql

      forward "/", Absinthe.Plug.GraphiQL,
        schema: ZenyWeb.Schema,
        interface: :playground,
        json_codec: Jason
    end
  end

  # OAuth2 callbacks — Ueberauth handles the redirect and callback phases
  scope "/auth", ZenyWeb do
    pipe_through :api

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
