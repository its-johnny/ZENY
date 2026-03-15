defmodule Zeny.MixProject do
  use Mix.Project

  def project do
    [
      app: :zeny,
      version: "0.1.0",
      elixir: "~> 1.15",
      elixirc_paths: elixirc_paths(Mix.env()),
      start_permanent: Mix.env() == :prod,
      aliases: aliases(),
      deps: deps()
    ]
  end

  # Configuration for the OTP application.
  def application do
    [
      mod: {Zeny.Application, []},
      extra_applications: [:logger, :runtime_tools]
    ]
  end

  # Specifies which paths to compile per environment.
  defp elixirc_paths(:test), do: ["lib", "test/support"]
  defp elixirc_paths(_), do: ["lib"]

  # Specifies your project dependencies.
  defp deps do
    [
      # Phoenix & Web
      {:phoenix, "~> 1.7.10"},
      {:phoenix_ecto, "~> 4.4"},
      {:phoenix_live_dashboard, "~> 0.8.3"},
      {:telemetry_metrics, "~> 0.6"},
      {:telemetry_poller, "~> 1.0"},
      {:telemetry_metrics_prometheus_core, "~> 1.1"},
      
      # Database
      {:ecto_sql, "~> 3.10"},
      {:postgrex, ">= 0.0.0"},
      
      # GraphQL
      {:absinthe, "~> 1.7"},
      {:absinthe_plug, "~> 1.5"},
      {:absinthe_phoenix, "~> 2.0"},
      {:dataloader, "~> 2.0"},
      
      # Authentication & Authorization
      {:guardian, "~> 2.3"},
      {:bcrypt_elixir, "~> 3.0"},
      {:nimble_totp, "~> 1.0"},
      {:eqrcode, "~> 0.1.10"},
      
      # Background Jobs
      {:oban, "~> 2.17"},
      
      # Redis
      {:redix, "~> 1.2"},
      
      # HTTP Client
      {:finch, "~> 0.16"},
      
      # JSON
      {:jason, "~> 1.4"},
      {:poison, "~> 5.0"},
      
      # CORS
      {:cors_plug, "~> 3.0"},
      
      # Rate Limiting
      {:hammer, "~> 6.1"},
      {:hammer_backend_redis, "~> 6.1"},
      
      # Email
      {:swoosh, "~> 1.14"},
      
      # File Upload & Storage
      {:ex_aws, "~> 2.5"},
      {:ex_aws_s3, "~> 2.4"},
      {:sweet_xml, "~> 0.7"},
      
      # OAuth
      {:ueberauth, "~> 0.10"},
      {:ueberauth_google, "~> 0.10"},
      {:ueberauth_apple, "~> 0.1"},
      
      # Utilities
      {:gettext, "~> 0.24"},
      {:plug_cowboy, "~> 2.6"},
      {:dns_cluster, "~> 0.1.1"},
      {:bandit, "~> 1.0"},
      
      # Development & Testing
      {:phoenix_live_reload, "~> 1.4", only: :dev},
      {:credo, "~> 1.7", only: [:dev, :test], runtime: false},
      {:dialyxir, "~> 1.4", only: [:dev, :test], runtime: false},
      {:ex_machina, "~> 2.7", only: :test},
      {:faker, "~> 0.17", only: [:dev, :test]},
      {:stream_data, "~> 0.6", only: :test}
    ]
  end

  # Aliases are shortcuts or tasks specific to the current project.
  defp aliases do
    [
      setup: ["deps.get", "ecto.setup"],
      "ecto.setup": ["ecto.create", "ecto.migrate", "run priv/repo/seeds.exs"],
      "ecto.reset": ["ecto.drop", "ecto.setup"],
      test: ["ecto.create --quiet", "ecto.migrate --quiet", "test"]
    ]
  end
end
