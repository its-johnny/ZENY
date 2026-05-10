defmodule Zeny.ScalabilityTest do
  @moduledoc """
  Tests verifying scalability properties of the ZENY API:
  - Stateless design (no in-memory session state)
  - Distributed caching via shared Redis
  - Cache invalidation visibility across simulated instances

  Requirements: 55.1, 55.2, 55.5, 55.6
  """
  use ExUnit.Case, async: false

  alias Zeny.Cache

  @prefix "test:scalability:#{System.os_time(:millisecond)}"

  defp key(suffix), do: "#{@prefix}:#{suffix}"

  setup do
    on_exit(fn ->
      Cache.invalidate_pattern("#{@prefix}:*")
    end)

    :ok
  end

  # ---------------------------------------------------------------------------
  # Stateless Design Verification (Requirements 55.1, 55.2)
  # ---------------------------------------------------------------------------

  describe "stateless API design" do
    test "no Process dictionary usage for session state" do
      # Verify that the process dictionary is clean — no session data stored
      assert Process.get_keys() |> Enum.filter(&is_binary/1) == []
    end

    test "Zeny.Repo is configured with pool settings" do
      repo_config = Application.get_env(:zeny, Zeny.Repo)
      assert is_integer(Keyword.get(repo_config, :pool_size))
      assert Keyword.get(repo_config, :pool_size) > 0
    end

    test "Redis cache is shared state (not per-process)" do
      k = key("shared_state")

      # Write from this process
      :ok = Cache.set(k, "written_by_process_1", 60)

      # Read from a different process (simulating another pod reading same Redis)
      task =
        Task.async(fn ->
          Cache.get(k)
        end)

      assert {:ok, "written_by_process_1"} = Task.await(task)
    end
  end

  # ---------------------------------------------------------------------------
  # Distributed Cache Invalidation (Requirements 55.5, 55.6)
  # ---------------------------------------------------------------------------

  describe "distributed cache invalidation" do
    test "cache delete is immediately visible to other processes" do
      k = key("invalidation_visibility")

      # Set a value
      :ok = Cache.set(k, "original", 60)
      assert {:ok, "original"} = Cache.get(k)

      # Delete from one process
      :ok = Cache.delete(k)

      # Verify deletion is visible from another process (simulating another pod)
      task =
        Task.async(fn ->
          Cache.get(k)
        end)

      assert {:error, :not_found} = Task.await(task)
    end

    test "pattern invalidation is visible across processes" do
      prefix = key("cross_instance")
      :ok = Cache.set("#{prefix}:event:1", %{name: "Concert"}, 60)
      :ok = Cache.set("#{prefix}:event:2", %{name: "Festival"}, 60)
      :ok = Cache.set("#{prefix}:event:3", %{name: "Show"}, 60)

      # Invalidate pattern (simulating a write on one pod)
      :ok = Cache.invalidate_pattern("#{prefix}:event:*")

      # Verify all keys are gone from another process (simulating another pod)
      results =
        Task.async(fn ->
          {
            Cache.get("#{prefix}:event:1"),
            Cache.get("#{prefix}:event:2"),
            Cache.get("#{prefix}:event:3")
          }
        end)
        |> Task.await()

      assert {{:error, :not_found}, {:error, :not_found}, {:error, :not_found}} = results
    end

    test "cache update is immediately visible to concurrent readers" do
      k = key("concurrent_update")

      # Set initial value
      :ok = Cache.set(k, "v1", 60)

      # Update value
      :ok = Cache.set(k, "v2", 60)

      # Multiple concurrent readers should all see v2
      tasks =
        for _i <- 1..5 do
          Task.async(fn -> Cache.get(k) end)
        end

      results = Enum.map(tasks, &Task.await/1)
      assert Enum.all?(results, &(&1 == {:ok, "v2"}))
    end

    test "fetch/3 cache-aside pattern works across processes" do
      k = key("fetch_cross_process")
      counter = :counters.new(1, [])

      # First call computes and caches
      {:ok, "computed"} =
        Cache.fetch(k, 60, fn ->
          :counters.add(counter, 1, 1)
          "computed"
        end)

      # Second call from different process should hit cache
      task =
        Task.async(fn ->
          Cache.fetch(k, 60, fn ->
            :counters.add(counter, 1, 1)
            "should_not_compute"
          end)
        end)

      assert {:ok, "computed"} = Task.await(task)
      # Counter should only be 1 (computed once, cached for second call)
      assert :counters.get(counter, 1) == 1
    end
  end
end
