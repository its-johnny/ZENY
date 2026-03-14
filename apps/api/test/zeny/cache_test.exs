defmodule Zeny.CacheTest do
  use ExUnit.Case, async: false

  alias Zeny.Cache

  # Use a unique prefix per test run to avoid cross-test pollution
  @prefix "test:cache:#{System.os_time(:millisecond)}"

  defp key(suffix), do: "#{@prefix}:#{suffix}"

  setup do
    on_exit(fn ->
      Cache.invalidate_pattern("#{@prefix}:*")
    end)

    :ok
  end

  # ---------------------------------------------------------------------------
  # get/set
  # ---------------------------------------------------------------------------

  describe "set/3 and get/1" do
    test "stores and retrieves a string value" do
      k = key("str")
      assert :ok = Cache.set(k, "hello", 60)
      assert {:ok, "hello"} = Cache.get(k)
    end

    test "stores and retrieves a map value" do
      k = key("map")
      value = %{id: 1, name: "event"}
      assert :ok = Cache.set(k, value, 60)
      assert {:ok, ^value} = Cache.get(k)
    end

    test "stores and retrieves a list value" do
      k = key("list")
      value = [1, 2, 3]
      assert :ok = Cache.set(k, value, 60)
      assert {:ok, ^value} = Cache.get(k)
    end

    test "returns :not_found for missing key" do
      assert {:error, :not_found} = Cache.get(key("missing_#{:rand.uniform(999_999)}"))
    end

    test "respects TTL expiry" do
      k = key("ttl")
      assert :ok = Cache.set(k, "expires", 1)
      # Wait for TTL to expire
      Process.sleep(1_100)
      assert {:error, :not_found} = Cache.get(k)
    end

    test "overwrites existing value" do
      k = key("overwrite")
      Cache.set(k, "first", 60)
      Cache.set(k, "second", 60)
      assert {:ok, "second"} = Cache.get(k)
    end
  end

  # ---------------------------------------------------------------------------
  # delete/1
  # ---------------------------------------------------------------------------

  describe "delete/1" do
    test "removes an existing key" do
      k = key("del")
      Cache.set(k, "value", 60)
      assert :ok = Cache.delete(k)
      assert {:error, :not_found} = Cache.get(k)
    end

    test "is idempotent for missing keys" do
      assert :ok = Cache.delete(key("nonexistent_#{:rand.uniform(999_999)}"))
    end
  end

  # ---------------------------------------------------------------------------
  # invalidate_pattern/1
  # ---------------------------------------------------------------------------

  describe "invalidate_pattern/1" do
    test "removes all keys matching a glob pattern" do
      prefix = key("bulk")
      Cache.set("#{prefix}:a", 1, 60)
      Cache.set("#{prefix}:b", 2, 60)
      Cache.set("#{prefix}:c", 3, 60)

      assert :ok = Cache.invalidate_pattern("#{prefix}:*")

      assert {:error, :not_found} = Cache.get("#{prefix}:a")
      assert {:error, :not_found} = Cache.get("#{prefix}:b")
      assert {:error, :not_found} = Cache.get("#{prefix}:c")
    end

    test "does not remove keys outside the pattern" do
      k_in = key("scope:inside")
      k_out = key("other:outside")
      Cache.set(k_in, "in", 60)
      Cache.set(k_out, "out", 60)

      Cache.invalidate_pattern(key("scope:*"))

      assert {:error, :not_found} = Cache.get(k_in)
      assert {:ok, "out"} = Cache.get(k_out)
    end
  end

  # ---------------------------------------------------------------------------
  # fetch/3 (cache-aside)
  # ---------------------------------------------------------------------------

  describe "fetch/3" do
    test "calls fun and caches result on miss" do
      k = key("fetch_miss")
      called = :counters.new(1, [])

      result =
        Cache.fetch(k, 60, fn ->
          :counters.add(called, 1, 1)
          "computed"
        end)

      assert {:ok, "computed"} = result
      assert :counters.get(called, 1) == 1
      # Second call should hit cache, not call fun again
      Cache.fetch(k, 60, fn ->
        :counters.add(called, 1, 1)
        "computed_again"
      end)

      assert :counters.get(called, 1) == 1
    end

    test "returns cached value on hit without calling fun" do
      k = key("fetch_hit")
      Cache.set(k, "cached", 60)

      {:ok, value} =
        Cache.fetch(k, 60, fn -> raise "should not be called" end)

      assert value == "cached"
    end

    test "caches the computed value for subsequent calls" do
      k = key("fetch_persist")
      Cache.fetch(k, 60, fn -> %{data: "result"} end)
      assert {:ok, %{data: "result"}} = Cache.get(k)
    end
  end
end
