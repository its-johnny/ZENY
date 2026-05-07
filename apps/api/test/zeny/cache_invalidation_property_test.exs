defmodule Zeny.CacheInvalidationPropertyTest do
  @moduledoc """
  Property-based tests for cache invalidation behavior.

  **Property 40: Cache invalidation on update**
  **Validates: Requirements 57.5**

  Tests that cache invalidation works correctly across multiple scenarios:
  1. set → delete → key not found
  2. set → invalidate_pattern (matching) → key not found
  3. set → invalidate_pattern (non-matching) → key still found
  4. fetch → delete → key not found (cache-aside invalidation)
  """

  use ExUnit.Case, async: false
  use ExUnitProperties

  alias Zeny.Cache

  # Use a unique prefix per test run to avoid cross-test pollution
  @prefix "test:prop:cache:#{System.os_time(:millisecond)}"

  defp key(suffix), do: "#{@prefix}:#{suffix}"

  setup do
    on_exit(fn ->
      Cache.invalidate_pattern("#{@prefix}:*")
    end)

    :ok
  end

  # ---------------------------------------------------------------------------
  # Property 40: Cache invalidation on update
  # Validates: Requirements 57.5
  # ---------------------------------------------------------------------------

  property "set then delete removes key from cache" do
    check all key_suffix <- StreamData.string(:alphanumeric, min_length: 1),
              value <- StreamData.term(),
              max_runs: 10 do
      k = key(key_suffix)

      # Set a value
      assert :ok = Cache.set(k, value, 60)
      assert {:ok, ^value} = Cache.get(k)

      # Delete it
      assert :ok = Cache.delete(k)

      # Key should not be found
      assert {:error, :not_found} = Cache.get(k)
    end
  end

  property "set then invalidate_pattern with matching glob removes key" do
    check all key_suffix <- StreamData.string(:alphanumeric, min_length: 1),
              value <- StreamData.term(),
              max_runs: 10 do
      k = key("match:#{key_suffix}")

      # Set a value
      assert :ok = Cache.set(k, value, 60)
      assert {:ok, ^value} = Cache.get(k)

      # Invalidate with matching pattern
      assert :ok = Cache.invalidate_pattern(key("match:*"))

      # Key should not be found
      assert {:error, :not_found} = Cache.get(k)
    end
  end

  property "set then invalidate_pattern with non-matching glob preserves key" do
    check all key_suffix <- StreamData.string(:alphanumeric, min_length: 1),
              value <- StreamData.term(),
              max_runs: 10 do
      k = key("keep:#{key_suffix}")

      # Set a value
      assert :ok = Cache.set(k, value, 60)
      assert {:ok, ^value} = Cache.get(k)

      # Invalidate with non-matching pattern
      assert :ok = Cache.invalidate_pattern(key("other:*"))

      # Key should still be found
      assert {:ok, ^value} = Cache.get(k)

      # Clean up
      Cache.delete(k)
    end
  end

  property "fetch then delete removes cached value" do
    check all key_suffix <- StreamData.string(:alphanumeric, min_length: 1),
              value <- StreamData.term(),
              max_runs: 10 do
      k = key("fetch:#{key_suffix}")

      # Fetch (cache-aside) — will call fun and cache result
      {:ok, result} = Cache.fetch(k, 60, fn -> value end)
      assert result == value

      # Verify it's cached
      assert {:ok, ^value} = Cache.get(k)

      # Delete (simulates cache invalidation after data update)
      assert :ok = Cache.delete(k)

      # Key should not be found
      assert {:error, :not_found} = Cache.get(k)
    end
  end
end
