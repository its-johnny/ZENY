defmodule Zeny.MixProject do
  use Mix.Project

  def project do
    [
      app: :zeny,
      version: "0.1.0",
      elixir: "~> 1.18",
      elixirc_paths: elixirc_paths(Mix.env()),
      start_permanent: Mix.env() == :prod,
      test_coverage: [tool: ExCoveralls],
      aliases: aliases(),
      deps: deps(),
      listeners: [Phoenix.CodeReloader]
    ]
  end

  def cli do
    [
      preferred_envs: [
        "test.fast": :test,
        coveralls: :test,
        "coveralls.detail": :test,
        "coveralls.html": :test,
        "coveralls.json": :test
      ]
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
      {:phoenix, "~> 1.8.0"},
      {:phoenix_ecto, "~> 4.7"},
      {:phoenix_live_dashboard, "~> 0.8.7"},
      {:telemetry_metrics, "~> 1.1"},
      {:telemetry_poller, "~> 1.3"},
      {:telemetry_metrics_prometheus_core, "~> 1.2"},

      # Database
      {:ecto_sql, "~> 3.13"},
      {:postgrex, ">= 0.0.0"},

      # GraphQL
      {:absinthe, "~> 1.10"},
      {:absinthe_plug, "~> 1.5"},
      {:absinthe_phoenix, "~> 2.0"},
      {:absinthe_relay, "~> 1.6"},
      {:dataloader, "~> 2.0"},

      # Authentication & Authorization
      {:guardian, "~> 2.4"},
      {:bcrypt_elixir, "~> 3.3"},
      {:nimble_totp, "~> 1.0"},
      {:qr_code, "~> 3.2"},

      # Background Jobs
      {:oban, "~> 2.22"},

      # Redis
      {:redix, "~> 1.5"},

      # HTTP Client
      {:finch, "~> 0.21"},

      # JSON
      {:jason, "~> 1.4"},

      # CORS
      {:cors_plug, "~> 3.0"},

      # Rate Limiting
      {:hammer, "~> 7.3"},
      {:hammer_backend_redis, "~> 7.1"},

      # Email
      {:swoosh, "~> 1.25"},

      # File Upload & Storage
      {:ex_aws, "~> 2.6"},
      {:ex_aws_s3, "~> 2.5"},
      {:sweet_xml, "~> 0.7"},
      {:image, "~> 0.67"},

      # OAuth
      {:ueberauth, "~> 0.10"},
      {:ueberauth_google, "~> 0.12"},
      {:ueberauth_apple, "~> 0.6"},

      # Utilities
      {:gettext, "~> 1.0"},
      {:plug_cowboy, "~> 2.8"},
      {:dns_cluster, "~> 0.2"},
      {:bandit, "~> 1.11"},
      {:tzdata, "~> 1.1"},

      # Error Tracking
      {:sentry, "~> 13.1"},
      {:hackney, "~> 1.25"},

      # Distributed Tracing (Requirements: 53.5, 74.7)
      {:opentelemetry, "~> 1.7"},
      {:opentelemetry_api, "~> 1.5"},
      {:opentelemetry_exporter, "~> 1.10"},
      {:opentelemetry_phoenix, "~> 2.0"},
      {:opentelemetry_ecto, "~> 1.2"},
      {:opentelemetry_finch, "~> 0.2"},

      # Development & Testing
      {:phoenix_live_reload, "~> 1.6", only: :dev},
      {:credo, "~> 1.7", only: [:dev, :test], runtime: false},
      {:dialyxir, "~> 1.4", only: [:dev, :test], runtime: false},
      {:mix_audit, "~> 2.1", only: [:dev, :test], runtime: false},
      {:sobelow, "~> 0.14", only: [:dev, :test], runtime: false},
      {:excoveralls, "~> 0.18", only: :test},
      {:ex_machina, "~> 2.8", only: :test},
      {:faker, "~> 0.18", only: [:dev, :test]},
      {:stream_data, "~> 1.3", only: :test}
    ]
  end

  # Aliases are shortcuts or tasks specific to the current project.
  defp aliases do
    [
      setup: ["deps.get", "ecto.setup"],
      "ecto.setup": ["ecto.create", "ecto.migrate", "run priv/repo/seeds.exs"],
      "ecto.reset": ["ecto.drop", "ecto.setup"],
      # Full test suite including property tests
      test: ["ecto.create --quiet", "ecto.migrate --quiet", "test"],
      # Fast unit tests only — skips slow property tests
      "test.fast": ["ecto.create --quiet", "ecto.migrate --quiet", "test --exclude property"],
      # Pure function tests — no DB required (runs Mix.Tasks.Test directly, bypassing ecto setup)
      "test.pure": &Mix.Tasks.Test.run/1,
      # Demo seed for TFG presentation
      "seed.demo": ["run priv/repo/seeds/demo.exs"]
    ]
  end
end
