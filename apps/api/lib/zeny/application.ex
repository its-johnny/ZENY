defmodule Zeny.Application do
  # See https://hexdocs.pm/elixir/Application.html
  # for more information on OTP Applications
  @moduledoc false

  use Application

  @impl true
  def start(_type, _args) do
    children = [
      # Start the Telemetry supervisor
      ZenyWeb.Telemetry,
      # Start the Ecto repository
      Zeny.Repo,
      # Start the PubSub system
      {Phoenix.PubSub, name: Zeny.PubSub},
      # Start Finch for HTTP requests
      {Finch, name: Zeny.Finch},
      # Start Oban for background jobs
      {Oban, Application.fetch_env!(:zeny, Oban)},
      # Start Redis connection pool
      {Redix, name: :redix, host: redis_config()[:host], port: redis_config()[:port], database: redis_config()[:database] || 0},
      # Start the Endpoint (http/https)
      ZenyWeb.Endpoint
      # Start a worker by calling: Zeny.Worker.start_link(arg)
      # {Zeny.Worker, arg}
    ]

    # See https://hexdocs.pm/elixir/Supervisor.html
    # for other strategies and supported options
    opts = [strategy: :one_for_one, name: Zeny.Supervisor]
    Supervisor.start_link(children, opts)
  end

  # Tell Phoenix to update the endpoint configuration
  # whenever the application is updated.
  @impl true
  def config_change(changed, _new, removed) do
    ZenyWeb.Endpoint.config_change(changed, removed)
    :ok
  end

  defp redis_config do
    Application.get_env(:zeny, :redis, [])
  end
end
