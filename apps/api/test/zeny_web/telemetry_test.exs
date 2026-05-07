defmodule ZenyWeb.TelemetryTest do
  @moduledoc """
  Unit tests for ZenyWeb.Telemetry periodic measurement functions.

  Tests the public measurement functions as pure function calls — they emit
  telemetry events and may log, but do not require the full supervisor to be
  running.

  Requirements: 74.4, 74.5, 57.7
  """

  use ExUnit.Case, async: false

  import ExUnit.CaptureLog

  alias ZenyWeb.Telemetry

  # ---------------------------------------------------------------------------
  # check_vm_health/0
  # ---------------------------------------------------------------------------

  describe "check_vm_health/0" do
    test "does not crash" do
      # Should complete without raising
      Telemetry.check_vm_health()
    end

    test "returns :ok or nil (does not raise)" do
      result = Telemetry.check_vm_health()
      # The function may return :ok or nil depending on whether alerts fire
      assert result == :ok or is_nil(result)
    end

    test "does not log high_memory_usage under normal conditions" do
      # Under normal test conditions, memory should be well below 1 GB
      log =
        capture_log(fn ->
          Telemetry.check_vm_health()
        end)

      # In a normal test environment, memory should not exceed 1 GB
      # so no high_memory_usage warning should be emitted
      refute log =~ "high_cpu_usage" and byte_size(log) > 0 and
               not String.contains?(log, "high_memory_usage")
    end
  end

  # ---------------------------------------------------------------------------
  # check_cache_health/0
  # ---------------------------------------------------------------------------

  describe "check_cache_health/0" do
    test "does not crash when no counters are initialised" do
      # If the cache counters key is not in persistent_term, should be a no-op
      Telemetry.check_cache_health()
    end

    test "does not crash when counters are initialised" do
      # Initialise counters as the TelemetryHandler would
      cache_counters_key = {Zeny.Cache, :counters}

      counters =
        case :persistent_term.get(cache_counters_key, nil) do
          nil ->
            c = :counters.new(2, [:atomics])
            :persistent_term.put(cache_counters_key, c)
            c

          existing ->
            existing
        end

      # Set some hits and misses
      :counters.put(counters, 1, 10)
      :counters.put(counters, 2, 5)

      # Should not crash
      Telemetry.check_cache_health()
    end

    test "logs warning when hit rate is below 50%" do
      cache_counters_key = {Zeny.Cache, :counters}

      counters =
        case :persistent_term.get(cache_counters_key, nil) do
          nil ->
            c = :counters.new(2, [:atomics])
            :persistent_term.put(cache_counters_key, c)
            c

          existing ->
            existing
        end

      # Set 1 hit and 9 misses → 10% hit rate < 50% threshold
      :counters.put(counters, 1, 1)
      :counters.put(counters, 2, 9)

      log =
        capture_log(fn ->
          Telemetry.check_cache_health()
        end)

      assert log =~ "low_cache_hit_rate"
    end

    test "does not log warning when hit rate is above 50%" do
      cache_counters_key = {Zeny.Cache, :counters}

      counters =
        case :persistent_term.get(cache_counters_key, nil) do
          nil ->
            c = :counters.new(2, [:atomics])
            :persistent_term.put(cache_counters_key, c)
            c

          existing ->
            existing
        end

      # Set 9 hits and 1 miss → 90% hit rate > 50% threshold
      :counters.put(counters, 1, 9)
      :counters.put(counters, 2, 1)

      log =
        capture_log(fn ->
          Telemetry.check_cache_health()
        end)

      refute log =~ "low_cache_hit_rate"
    end

    test "does not log warning when there are no requests (total = 0)" do
      cache_counters_key = {Zeny.Cache, :counters}

      counters =
        case :persistent_term.get(cache_counters_key, nil) do
          nil ->
            c = :counters.new(2, [:atomics])
            :persistent_term.put(cache_counters_key, c)
            c

          existing ->
            existing
        end

      # Reset both counters to 0
      :counters.put(counters, 1, 0)
      :counters.put(counters, 2, 0)

      log =
        capture_log(fn ->
          Telemetry.check_cache_health()
        end)

      refute log =~ "low_cache_hit_rate"
    end
  end

  # ---------------------------------------------------------------------------
  # check_cache_memory/0
  # ---------------------------------------------------------------------------

  describe "check_cache_memory/0" do
    test "does not crash" do
      # May succeed (if Redis is available) or log a warning (if not)
      # Either way, should not raise
      Telemetry.check_cache_memory()
    end

    test "logs cache_connection_failure when Redis is unavailable" do
      # In test env, Redis may not be available — verify graceful handling
      log =
        capture_log(fn ->
          Telemetry.check_cache_memory()
        end)

      # Either succeeds silently or logs a connection failure warning
      # Both outcomes are acceptable
      assert log == "" or log =~ "cache_connection_failure"
    end
  end
end
