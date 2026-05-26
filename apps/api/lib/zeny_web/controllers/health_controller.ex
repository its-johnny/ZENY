defmodule ZenyWeb.HealthController do
  use ZenyWeb, :controller

  @moduledoc """
  Health check endpoint for monitoring and load balancers.
  Checks connectivity to critical services: database, Redis.
  """

  alias Ecto.Adapters.SQL
  alias Zeny.Tickets

  def index(conn, _params) do
    health_status = %{
      status: "healthy",
      timestamp: DateTime.utc_now() |> DateTime.to_iso8601(),
      services: check_services(),
      capabilities: %{
        demo_checkout: Tickets.demo_mode?()
      }
    }

    status_code = if all_services_healthy?(health_status.services), do: 200, else: 503

    origin = conn |> get_req_header("origin") |> List.first()
    allowed_origins = ZenyWeb.Plugs.CORS.allowed_origins()

    conn =
      if origin in allowed_origins do
        conn
        |> put_resp_header("access-control-allow-origin", origin)
        |> put_resp_header("access-control-allow-methods", "GET, OPTIONS")
        |> put_resp_header("access-control-allow-headers", "Content-Type, Authorization, Accept")
        |> put_resp_header("access-control-allow-credentials", "true")
      else
        conn
      end

    conn
    |> put_status(status_code)
    |> json(health_status)
  end

  defp check_services do
    %{
      database: check_database(),
      redis: check_redis(),
      meilisearch: check_meilisearch(),
      api: %{status: "healthy"}
    }
  end

  defp check_database do
    # APPROVED_RAW_SQL: Hardcoded connectivity probe with no user input and an
    # empty parameter list. Approved exception SQL-EX-001 (see SECURITY_SQL_AUDIT.md).
    case SQL.query(Zeny.Repo, "SELECT 1", []) do
      {:ok, _} -> %{status: "healthy"}
      {:error, reason} -> %{status: "unhealthy", error: inspect(reason)}
    end
  rescue
    error -> %{status: "unhealthy", error: inspect(error)}
  end

  defp check_redis do
    case Redix.command(:redix_pool_0, ["PING"]) do
      {:ok, "PONG"} -> %{status: "healthy"}
      {:error, reason} -> %{status: "unhealthy", error: inspect(reason)}
    end
  rescue
    error -> %{status: "unhealthy", error: inspect(error)}
  catch
    :exit, reason -> %{status: "unhealthy", error: inspect(reason)}
  end

  defp check_meilisearch do
    url = Application.get_env(:zeny, :meilisearch, []) |> Keyword.get(:url, "http://localhost:7700")

    request = Finch.build(:get, "#{url}/health")

    case Finch.request(request, Zeny.Finch) do
      {:ok, %Finch.Response{status: 200, body: body}} ->
        case Jason.decode(body) do
          {:ok, %{"status" => "available"}} -> %{status: "healthy"}
          _ -> %{status: "unhealthy", error: "unexpected response body"}
        end

      {:ok, %Finch.Response{status: status}} ->
        %{status: "unhealthy", error: "unexpected status #{status}"}

      {:error, reason} ->
        %{status: "unhealthy", error: inspect(reason)}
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
