defmodule Zeny.IdempotencyPropertyTest do
  @moduledoc """
  Property-based tests for idempotency key deduplication.

  **Property 41: Idempotency key deduplication**
  **Validates: Requirements 67.2, 67.3**

  For any request with an idempotency key, if a previous request with the same
  key exists within 24 hours, the cached response should be returned instead of
  processing the request again.
  """

  use ExUnit.Case, async: false
  use ExUnitProperties

  @moduletag :property

  alias Zeny.Idempotency

  @prefix "test:prop:idem:#{System.os_time(:millisecond)}"

  defp unique_key(suffix), do: "#{@prefix}:#{suffix}"

  setup do
    on_exit(fn ->
      Zeny.Cache.invalidate_pattern("idempotency:#{@prefix}:*")
    end)

    :ok
  end

  # ---------------------------------------------------------------------------
  # Property 41: Idempotency key deduplication
  # Validates: Requirements 67.2, 67.3
  # ---------------------------------------------------------------------------

  property "duplicate requests with same idempotency key return cached response" do
    check all key_suffix <- StreamData.string(:alphanumeric, min_length: 4, max_length: 32),
              response_value <- StreamData.string(:alphanumeric, min_length: 1, max_length: 64),
              max_runs: 50 do
      key = unique_key(key_suffix)

      original_response = %{"value" => response_value, "id" => key_suffix}

      # First request — should execute and cache
      result1 = Idempotency.execute(key, fn ->
        {:ok, original_response}
      end)

      assert {:ok, ^original_response} = result1

      # Second request with same key — should return cached response
      result2 = Idempotency.execute(key, fn ->
        {:ok, %{"value" => "SHOULD_NOT_BE_RETURNED", "id" => "different"}}
      end)

      assert {:duplicate, cached} = result2
      assert cached["value"] == response_value
      assert cached["id"] == key_suffix
    end
  end

  property "different idempotency keys produce independent results" do
    check all key1_suffix <- StreamData.string(:alphanumeric, min_length: 4, max_length: 16),
              key2_suffix <- StreamData.string(:alphanumeric, min_length: 4, max_length: 16),
              key1_suffix != key2_suffix,
              max_runs: 30 do
      key1 = unique_key("a:#{key1_suffix}")
      key2 = unique_key("b:#{key2_suffix}")

      response1 = %{"key" => "first", "suffix" => key1_suffix}
      response2 = %{"key" => "second", "suffix" => key2_suffix}

      # Execute with first key
      {:ok, r1} = Idempotency.execute(key1, fn -> {:ok, response1} end)
      assert r1["key"] == "first"

      # Execute with second key — should be independent
      {:ok, r2} = Idempotency.execute(key2, fn -> {:ok, response2} end)
      assert r2["key"] == "second"

      # Verify first key still returns its cached response
      {:duplicate, cached1} = Idempotency.execute(key1, fn -> {:ok, %{"key" => "wrong"}} end)
      assert cached1["key"] == "first"
      assert cached1["suffix"] == key1_suffix
    end
  end

  property "failed operations release key for retry" do
    check all key_suffix <- StreamData.string(:alphanumeric, min_length: 4, max_length: 32),
              max_runs: 30 do
      key = unique_key("fail:#{key_suffix}")

      # First attempt fails
      result1 = Idempotency.execute(key, fn ->
        {:error, :temporary_failure}
      end)

      assert {:error, :temporary_failure} = result1

      # Retry should be allowed (key was released)
      success_response = %{"recovered" => true, "suffix" => key_suffix}

      result2 = Idempotency.execute(key, fn ->
        {:ok, success_response}
      end)

      assert {:ok, ^success_response} = result2
    end
  end
end
