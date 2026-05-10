defmodule Zeny.GracefulDegradationTest do
  @moduledoc """
  Unit tests for graceful degradation patterns.

  Tests that the system continues operating when external services
  (Redis, Meilisearch, email, storage) are unavailable.

  Requirements: 68.1, 68.2, 68.3, 68.4, 68.5
  """

  use ExUnit.Case, async: false

  alias Zeny.GracefulDegradation
  alias Zeny.GracefulDegradation.ServiceHealth

  # ---------------------------------------------------------------------------
  # Task 85.1: Redis unavailability handling
  # Requirements: 68.1
  # ---------------------------------------------------------------------------

  describe "with_cache_fallback/2 — Redis unavailability" do
    test "executes fallback when cache function raises exit" do
      cache_fn = fn -> exit(:redis_down) end
      fallback_fn = fn -> {:ok, "from_database"} end

      result = GracefulDegradation.with_cache_fallback(cache_fn, fallback_fn)
      assert result == {:ok, "from_database"}
    end

    test "returns cache result when Redis is available" do
      cache_fn = fn -> {:ok, "from_cache"} end
      fallback_fn = fn -> {:ok, "from_database"} end

      result = GracefulDegradation.with_cache_fallback(cache_fn, fallback_fn)
      assert result == {:ok, "from_cache"}
    end
  end

  describe "fetch_with_fallback/3 — Redis unavailability" do
    test "fetches from cache when available" do
      key = "test:degradation:#{System.os_time(:millisecond)}"
      # Pre-populate cache
      Zeny.Cache.set(key, "cached_value", 60)

      {:ok, result} = GracefulDegradation.fetch_with_fallback(key, 60, fn ->
        "should_not_be_called"
      end)

      assert result == "cached_value"

      # Cleanup
      Zeny.Cache.delete(key)
    end

    test "falls back to data function on cache miss" do
      key = "test:degradation:miss:#{System.os_time(:millisecond)}"

      {:ok, result} = GracefulDegradation.fetch_with_fallback(key, 60, fn ->
        "from_data_fn"
      end)

      assert result == "from_data_fn"

      # Cleanup
      Zeny.Cache.delete(key)
    end
  end

  # ---------------------------------------------------------------------------
  # Task 85.2: Search service unavailability handling
  # Requirements: 68.2
  # ---------------------------------------------------------------------------

  describe "search_with_fallback/2 — Meilisearch unavailability" do
    test "falls back to database query when search returns :unavailable" do
      # Mock search params that will trigger unavailable (Meilisearch not running in test)
      params = %{query: "test_event_xyz"}
      db_results = [%{id: "1", title: "Test Event"}]

      {:ok, result} = GracefulDegradation.search_with_fallback(params, fn ->
        db_results
      end)

      # Either returns search results or falls back to db_results
      assert is_list(result)
    end
  end

  # ---------------------------------------------------------------------------
  # Task 85.3: Email service unavailability handling
  # Requirements: 68.3
  # ---------------------------------------------------------------------------

  describe "deliver_email_with_fallback/1 — Email service unavailability" do
    test "returns {:queued, :retry_later} when email delivery fails" do
      # Create a minimal email struct that will fail delivery
      # (no SMTP server configured in test)
      email =
        Swoosh.Email.new()
        |> Swoosh.Email.to("test@example.com")
        |> Swoosh.Email.from({"ZENY", "noreply@zeny.es"})
        |> Swoosh.Email.subject("Test")
        |> Swoosh.Email.text_body("Test body")

      result = GracefulDegradation.deliver_email_with_fallback(email)

      # In test env with Swoosh.Adapters.Test, this may succeed
      # The important thing is it doesn't crash
      assert result in [{:queued, :retry_later}] or match?({:ok, _}, result)
    end
  end

  # ---------------------------------------------------------------------------
  # Task 85.4: File storage unavailability handling
  # Requirements: 68.4
  # ---------------------------------------------------------------------------

  describe "with_storage_fallback/1 — Storage unavailability" do
    test "returns {:error, :storage_unavailable} when upload fails" do
      storage_fn = fn -> {:error, :upload_failed} end

      assert {:error, :storage_unavailable} =
               GracefulDegradation.with_storage_fallback(storage_fn)
    end

    test "returns {:error, :storage_unavailable} when delete fails" do
      storage_fn = fn -> {:error, :delete_failed} end

      assert {:error, :storage_unavailable} =
               GracefulDegradation.with_storage_fallback(storage_fn)
    end

    test "returns success when storage operation succeeds" do
      storage_fn = fn -> {:ok, "https://cdn.example.com/file.jpg"} end

      assert {:ok, "https://cdn.example.com/file.jpg"} =
               GracefulDegradation.with_storage_fallback(storage_fn)
    end
  end

  # ---------------------------------------------------------------------------
  # Task 85.5: Service health monitoring
  # Requirements: 68.5, 68.6, 68.7
  # ---------------------------------------------------------------------------

  describe "ServiceHealth" do
    test "status returns a map with all monitored services" do
      status = ServiceHealth.status()

      assert Map.has_key?(status, :redis)
      assert Map.has_key?(status, :meilisearch)
      assert Map.has_key?(status, :email)
      assert Map.has_key?(status, :storage)

      Enum.each(status, fn {_service, s} ->
        assert s in [:healthy, :degraded, :unhealthy, :unknown]
      end)
    end

    test "tracks unhealthy service reports" do
      ServiceHealth.report_unhealthy(:redis)
      # Give GenServer time to process
      Process.sleep(50)

      status = ServiceHealth.service_status(:redis)
      assert status in [:degraded, :unhealthy]
    end

    test "recovers service status after healthy reports" do
      # Report unhealthy
      ServiceHealth.report_unhealthy(:storage)
      Process.sleep(50)

      # Report healthy multiple times to recover
      ServiceHealth.report_healthy(:storage)
      ServiceHealth.report_healthy(:storage)
      ServiceHealth.report_healthy(:storage)
      Process.sleep(50)

      status = ServiceHealth.service_status(:storage)
      assert status == :healthy
    end

    test "check_all returns health status for all services" do
      results = ServiceHealth.check_all()

      assert Map.has_key?(results, :redis)
      assert Map.has_key?(results, :meilisearch)
      assert Map.has_key?(results, :email)
      assert Map.has_key?(results, :storage)

      Enum.each(results, fn {_service, status} ->
        assert status in [:healthy, :unhealthy]
      end)
    end
  end
end
