defmodule ZenyWeb.HealthControllerTest do
  @moduledoc """
  Tests for the /health endpoint.

  Verifies that:
  - Returns 200 with full healthy status when all services are up
  - Returns 503 when the database is unhealthy
  - Returns 503 when Redis is unhealthy
  - Response always includes required keys: status, timestamp, services
  - Services map always includes: database, redis, meilisearch, api keys

  Requirements: 43.1, 43.2, 43.3, 43.4, 43.5
  """

  use ZenyWeb.ConnCase

  # ---------------------------------------------------------------------------
  # Happy path
  # ---------------------------------------------------------------------------

  describe "GET /health — all services healthy" do
    test "returns HTTP 200", %{conn: conn} do
      conn = get(conn, ~p"/health")
      assert conn.status == 200
    end

    test "returns status: healthy", %{conn: conn} do
      conn = get(conn, ~p"/health")
      response = json_response(conn, 200)
      assert response["status"] == "healthy"
    end

    test "response includes timestamp field", %{conn: conn} do
      conn = get(conn, ~p"/health")
      response = json_response(conn, 200)
      assert is_binary(response["timestamp"])
      # Verify it is a valid ISO 8601 timestamp
      assert {:ok, _, _} = DateTime.from_iso8601(response["timestamp"])
    end

    test "response includes services map with all required keys", %{conn: conn} do
      conn = get(conn, ~p"/health")
      response = json_response(conn, 200)
      services = response["services"]

      assert is_map(services)
      assert Map.has_key?(services, "database")
      assert Map.has_key?(services, "redis")
      assert Map.has_key?(services, "meilisearch")
      assert Map.has_key?(services, "api")
    end

    test "api service is always healthy", %{conn: conn} do
      conn = get(conn, ~p"/health")
      response = json_response(conn, 200)
      assert response["services"]["api"]["status"] == "healthy"
    end

    test "database service is healthy when DB is reachable", %{conn: conn} do
      conn = get(conn, ~p"/health")
      response = json_response(conn, 200)
      assert response["services"]["database"]["status"] == "healthy"
    end

    test "redis service is healthy when Redis is reachable", %{conn: conn} do
      conn = get(conn, ~p"/health")
      response = json_response(conn, 200)
      assert response["services"]["redis"]["status"] == "healthy"
    end
  end

  # ---------------------------------------------------------------------------
  # Unhealthy: database down
  # ---------------------------------------------------------------------------

  describe "GET /health — database unhealthy" do
    test "returns HTTP 503 when database is unreachable", %{conn: conn} do
      # Stop the Repo process temporarily to simulate a DB outage.
      # We use :sys.suspend/1 to freeze the Repo GenServer so that
      # SQL.query/3 times out or exits, triggering the rescue/catch in
      # check_database/0.  We resume it in on_exit so the sandbox is
      # not permanently broken for other tests.
      repo_pid = Process.whereis(Zeny.Repo)

      if repo_pid do
        :sys.suspend(repo_pid)

        on_exit(fn ->
          if Process.alive?(repo_pid), do: :sys.resume(repo_pid)
        end)
      end

      conn = get(conn, ~p"/health")
      assert conn.status == 503
    end

    test "response body includes database service with unhealthy status when DB is down", %{
      conn: conn
    } do
      repo_pid = Process.whereis(Zeny.Repo)

      if repo_pid do
        :sys.suspend(repo_pid)

        on_exit(fn ->
          if Process.alive?(repo_pid), do: :sys.resume(repo_pid)
        end)
      end

      conn = get(conn, ~p"/health")
      response = json_response(conn, 503)
      assert response["services"]["database"]["status"] == "unhealthy"
    end
  end

  # ---------------------------------------------------------------------------
  # Unhealthy: Redis down
  # ---------------------------------------------------------------------------

  describe "GET /health — Redis unhealthy" do
    test "returns HTTP 503 when Redis is unreachable", %{conn: conn} do
      # Suspend the Redix pool process to simulate a Redis outage.
      # The health controller catches :exit signals from Redix, so
      # suspending the named process causes the command call to exit.
      redis_pid = Process.whereis(:redix_pool_0)

      if redis_pid do
        :sys.suspend(redis_pid)

        on_exit(fn ->
          if Process.alive?(redis_pid), do: :sys.resume(redis_pid)
        end)
      end

      conn = get(conn, ~p"/health")
      assert conn.status == 503
    end

    test "response body includes redis service with unhealthy status when Redis is down", %{
      conn: conn
    } do
      redis_pid = Process.whereis(:redix_pool_0)

      if redis_pid do
        :sys.suspend(redis_pid)

        on_exit(fn ->
          if Process.alive?(redis_pid), do: :sys.resume(redis_pid)
        end)
      end

      conn = get(conn, ~p"/health")
      response = json_response(conn, 503)
      assert response["services"]["redis"]["status"] == "unhealthy"
    end
  end

  # ---------------------------------------------------------------------------
  # Response structure invariants (always present regardless of health)
  # ---------------------------------------------------------------------------

  describe "GET /health — response structure" do
    test "response always contains top-level status field", %{conn: conn} do
      conn = get(conn, ~p"/health")
      response = json_response(conn, :ok)
      assert Map.has_key?(response, "status")
    end

    test "response always contains top-level timestamp field", %{conn: conn} do
      conn = get(conn, ~p"/health")
      response = json_response(conn, :ok)
      assert Map.has_key?(response, "timestamp")
    end

    test "response always contains top-level services field", %{conn: conn} do
      conn = get(conn, ~p"/health")
      response = json_response(conn, :ok)
      assert Map.has_key?(response, "services")
    end

    test "meilisearch key is present in services", %{conn: conn} do
      conn = get(conn, ~p"/health")
      response = json_response(conn, :ok)
      assert Map.has_key?(response["services"], "meilisearch")
    end
  end
end
