defmodule ZenyWeb.HealthController do
  use ZenyWeb, :controller

  @moduledoc """
  Health check endpoint for monitoring and load balancers.
  Checks connectivity to critical services: database, Redis.
  """

  def index(conn, _params) do
    health_status = %{
      status: "healthy",
      timestamp: DateTime.utc_now() |> DateTime.to_iso8601(),
      services: check_services()
    }

    status_code = if all_services_healthy?(health_status.services), do: 200, else: 503

    conn
    |> put_status(status_code)
    |> json(health_status)
  end

  defp check_services do
    %{
      database: check_database(),
      redis: check_redis(),
      api: %{status: "healthy"}
    }
  end

  defp check_database do
    case Ecto.Adapters.SQL.query(Zeny.Repo, "SELECT 1", []) do
      {:ok, _} -> %{status: "healthy"}
      {:error, reason} -> %{status: "unhealthy", error: inspect(reason)}
    end
  rescue
    error -> %{status: "unhealthy", error: inspect(error)}
  end

  defp check_redis do
    case Redix.command(:redix, ["PING"]) do
      {:ok, "PONG"} -> %{status: "healthy"}
      {:error, reason} -> %{status: "unhealthy", error: inspect(reason)}
    end
  rescue
    error -> %{status: "unhealthy", error: inspect(error)}
  end

  defp all_services_healthy?(services) do
    services
    |> Map.values()
    |> Enum.all?(fn service -> service.status == "healthy" end)
  end
end
