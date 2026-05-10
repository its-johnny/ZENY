defmodule Zeny.IdempotencyTest do
  @moduledoc """
  Unit tests for idempotency key storage and deduplication.

  Requirements: 67.1, 67.2, 67.3, 67.4
  """

  use ExUnit.Case, async: false

  alias Zeny.Idempotency

  @prefix "test:idem:#{System.os_time(:millisecond)}"

  defp unique_key(suffix), do: "#{@prefix}:#{suffix}:#{System.unique_integer([:positive])}"

  setup do
    on_exit(fn ->
      # Clean up test keys
      Zeny.Cache.invalidate_pattern("idempotency:#{@prefix}:*")
    end)

    :ok
  end

  # ---------------------------------------------------------------------------
  # Task 86.1: Idempotency key storage
  # Requirements: 67.4, 67.6
  # ---------------------------------------------------------------------------

  describe "reserve/1 and check/1" do
    test "check returns :new for unknown key" do
      key = unique_key("new")
      assert {:ok, :new} = Idempotency.check(key)
    end

    test "reserve marks key as processing" do
      key = unique_key("reserve")
      assert :ok = Idempotency.reserve(key)
      assert {:ok, :processing} = Idempotency.check(key)
    end

    test "reserve returns :already_exists for duplicate key" do
      key = unique_key("dup")
      assert :ok = Idempotency.reserve(key)
      assert {:error, :already_exists} = Idempotency.reserve(key)
    end
  end

  describe "store_response/2" do
    test "stores response and returns it on subsequent check" do
      key = unique_key("store")
      Idempotency.reserve(key)

      response = %{"data" => %{"user_id" => "123"}, "message" => "created"}
      assert :ok = Idempotency.store_response(key, response)

      {:ok, cached} = Idempotency.check(key)
      assert cached["data"] == %{"user_id" => "123"}
      assert cached["message"] == "created"
      assert cached["status"] == "completed"
      assert cached["stored_at"] != nil
    end
  end

  describe "release/1" do
    test "removes a reserved key so it can be reused" do
      key = unique_key("release")
      Idempotency.reserve(key)
      assert {:ok, :processing} = Idempotency.check(key)

      Idempotency.release(key)
      assert {:ok, :new} = Idempotency.check(key)
    end
  end

  # ---------------------------------------------------------------------------
  # Task 86.2: Duplicate request handling
  # Requirements: 67.1, 67.2, 67.3
  # ---------------------------------------------------------------------------

  describe "execute/2" do
    test "executes operation for new key and caches response" do
      key = unique_key("exec")

      result = Idempotency.execute(key, fn ->
        {:ok, %{"user_id" => "abc", "action" => "created"}}
      end)

      assert {:ok, %{"user_id" => "abc", "action" => "created"}} = result
    end

    test "returns cached response for duplicate key" do
      key = unique_key("exec_dup")

      # First request
      Idempotency.execute(key, fn ->
        {:ok, %{"user_id" => "xyz", "action" => "created"}}
      end)

      # Second request with same key — should return cached response
      result = Idempotency.execute(key, fn ->
        {:ok, %{"user_id" => "different", "action" => "should_not_execute"}}
      end)

      assert {:duplicate, cached} = result
      assert cached["user_id"] == "xyz"
      assert cached["action"] == "created"
    end

    test "releases key on operation failure to allow retry" do
      key = unique_key("exec_fail")

      # First request fails
      result = Idempotency.execute(key, fn ->
        {:error, :something_went_wrong}
      end)

      assert {:error, :something_went_wrong} = result

      # Key should be released — retry should work
      result2 = Idempotency.execute(key, fn ->
        {:ok, %{"user_id" => "retry_success"}}
      end)

      assert {:ok, %{"user_id" => "retry_success"}} = result2
    end

    test "operation function is not called for duplicate requests" do
      key = unique_key("exec_no_call")
      counter = :counters.new(1, [])

      # First request
      Idempotency.execute(key, fn ->
        :counters.add(counter, 1, 1)
        {:ok, %{"count" => 1}}
      end)

      # Second request — function should NOT be called
      Idempotency.execute(key, fn ->
        :counters.add(counter, 1, 1)
        {:ok, %{"count" => 2}}
      end)

      assert :counters.get(counter, 1) == 1
    end
  end

  # ---------------------------------------------------------------------------
  # Task 86.5: Key expiration
  # Requirements: 67.4
  # ---------------------------------------------------------------------------

  describe "key expiration" do
    @tag :slow
    test "keys expire after TTL (simulated with short TTL)" do
      # We can't easily test 24-hour TTL, but we verify the mechanism works
      # by checking that the key is stored with an expiry
      key = unique_key("ttl")
      Idempotency.reserve(key)

      # Key should exist immediately
      assert {:ok, :processing} = Idempotency.check(key)

      # Verify the key has a TTL set in Redis
      {:ok, ttl} = Redix.command(:redix_pool_0, ["TTL", "idempotency:#{key}"])
      # TTL should be set (positive value, close to 86400)
      assert ttl > 0
      assert ttl <= 86_400
    end
  end
end
