defmodule Zeny.Application do
  # See https://hexdocs.pm/elixir/Application.html
  # for more information on OTP Applications
  @moduledoc false

  use Application

  alias Zeny.Workers.SearchSyncWorker

  @impl true
  def start(_type, _args) do
    # Attach log sanitization filter before anything else starts logging
    attach_log_filter()

    redis_children = Zeny.Cache.child_spec()

    children =
      [
        # Start the Telemetry supervisor
        ZenyWeb.Telemetry,
        # Start the Ecto repository
        Zeny.Repo,
        # Start secrets management service (ETS-backed, encrypted cache)
        Zeny.Secrets,
        # Start JWT key fetcher (RS256 key pair)
        Zeny.Auth.KeyFetcher,
        # Start rate limiter (Redis-backed, distributed)
        {Zeny.RateLimiter, [url: System.get_env("REDIS_URL") || "redis://localhost:6379"]},
        # Start the PubSub system
        {Phoenix.PubSub, name: Zeny.PubSub},
        # Start Finch for HTTP requests
        {Finch, name: Zeny.Finch},
        # Start Oban for background jobs
        {Oban, Application.fetch_env!(:zeny, Oban)}
      ] ++
        # Start Redis connection pool (Zeny.Cache)
        redis_children ++
        [
          # Start service health monitor (Requirements: 68.5, 68.6, 68.7)
          Zeny.GracefulDegradation.ServiceHealth,
          # Start the Endpoint (http/https)
          ZenyWeb.Endpoint
        ]

    Zeny.TelemetryHandler.attach()

    # Set up OpenTelemetry auto-instrumentation.
    # These calls register telemetry handlers that create OTel spans for
    # Phoenix requests, Ecto queries, and outbound Finch HTTP calls.
    # Requirements: 53.5, 74.7
    OpentelemetryPhoenix.setup(adapter: :bandit)
    OpentelemetryEcto.setup([:zeny, :repo])
    OpentelemetryFinch.setup()

    # See https://hexdocs.pm/elixir/Supervisor.html
    # for other strategies and supported options
    opts = [strategy: :one_for_one, name: Zeny.Supervisor]
    result = Supervisor.start_link(children, opts)

    schedule_search_sync()

    result
  end

  defp schedule_search_sync do
    %{}
    |> SearchSyncWorker.new()
    |> Oban.insert()
  rescue
    error ->
      require(Logger)
      Logger.warning("Could not schedule SearchSyncWorker: #{inspect(error)}")
  end

  # Tell Phoenix to update the endpoint configuration
  # whenever the application is updated.
  @impl true
  def config_change(changed, _new, removed) do
    ZenyWeb.Endpoint.config_change(changed, removed)
    :ok
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  # Attach the log sanitization filter to the default Erlang logger handler.
  # This ensures sensitive data is redacted from all log output at the handler
  # level, regardless of where the log call originates.
  # Requirements: 20.7, 72.7
  defp attach_log_filter do
    :logger.add_handler_filter(:default, :zeny_sanitize, {&Zeny.LogFilter.filter/2, :ok})
  rescue
    _ -> :ok
  end

end
