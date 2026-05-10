defmodule Zeny.Idempotency do
  @moduledoc """
  Idempotency key storage and deduplication for critical operations.

  Stores idempotency keys in Redis with a 24-hour TTL. When a duplicate
  request is detected (same idempotency key within 24 hours), the cached
  response is returned instead of processing the request again.

  Requirements: 67.1, 67.2, 67.3, 67.4, 67.5, 67.6
  """

  require Logger

  @key_prefix "idempotency:"
  @ttl_seconds 86_400  # 24 hours

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc """
  Checks if a request with the given idempotency key has been processed before.

  Returns:
    - `{:ok, :new}` — key does not exist, request should be processed
    - `{:ok, :processing}` — key exists but response not yet stored (in-flight)
    - `{:ok, cached_response}` — key exists with a cached response

  Requirements: 67.2, 67.3
  """
  @spec check(String.t()) :: {:ok, :new} | {:ok, :processing} | {:ok, map()}
  def check(idempotency_key) when is_binary(idempotency_key) do
    redis_key = build_key(idempotency_key)

    case redis_command(["GET", redis_key]) do
      {:ok, nil} ->
        {:ok, :new}

      {:ok, value} ->
        case Jason.decode(value) do
          {:ok, %{"status" => "processing"}} ->
            {:ok, :processing}

          {:ok, response} ->
            {:ok, response}

          {:error, _} ->
            {:ok, :new}
        end

      {:error, _reason} ->
        # Redis unavailable — allow request to proceed (graceful degradation)
        {:ok, :new}
    end
  end

  @doc """
  Marks an idempotency key as being processed (in-flight).

  This prevents duplicate concurrent requests from being processed simultaneously.
  Uses SET NX (set if not exists) to ensure atomicity.

  Returns:
    - `:ok` — key was successfully reserved
    - `{:error, :already_exists}` — key already exists (duplicate request)

  Requirements: 67.2, 67.4
  """
  @spec reserve(String.t()) :: :ok | {:error, :already_exists}
  def reserve(idempotency_key) when is_binary(idempotency_key) do
    redis_key = build_key(idempotency_key)
    value = Jason.encode!(%{"status" => "processing", "reserved_at" => DateTime.utc_now() |> DateTime.to_iso8601()})

    case redis_command(["SET", redis_key, value, "NX", "EX", to_string(@ttl_seconds)]) do
      {:ok, "OK"} ->
        :ok

      {:ok, nil} ->
        {:error, :already_exists}

      {:error, _reason} ->
        # Redis unavailable — allow request to proceed
        :ok
    end
  end

  @doc """
  Stores the response for an idempotency key.

  The response is stored as JSON with the 24-hour TTL. Subsequent requests
  with the same key will receive this cached response.

  Requirements: 67.3, 67.4, 67.6
  """
  @spec store_response(String.t(), map()) :: :ok
  def store_response(idempotency_key, response) when is_binary(idempotency_key) and is_map(response) do
    redis_key = build_key(idempotency_key)

    stored = Map.merge(response, %{
      "stored_at" => DateTime.utc_now() |> DateTime.to_iso8601(),
      "status" => "completed"
    })

    case redis_command(["SET", redis_key, Jason.encode!(stored), "EX", to_string(@ttl_seconds)]) do
      {:ok, _} ->
        :ok

      {:error, reason} ->
        Logger.warning("[Idempotency] Failed to store response for key=#{idempotency_key}: #{inspect(reason)}")
        :ok
    end
  end

  @doc """
  Removes an idempotency key (e.g., on processing failure to allow retry).

  Requirements: 67.4
  """
  @spec release(String.t()) :: :ok
  def release(idempotency_key) when is_binary(idempotency_key) do
    redis_key = build_key(idempotency_key)

    case redis_command(["DEL", redis_key]) do
      {:ok, _} -> :ok
      {:error, _} -> :ok
    end
  end

  @doc """
  Executes an operation with idempotency protection.

  If the idempotency key has been seen before, returns the cached response.
  Otherwise, executes the operation function and caches the result.

  The operation function should return `{:ok, response_map}` or `{:error, reason}`.
  Only successful responses are cached.

  Requirements: 67.1, 67.2, 67.3
  """
  @spec execute(String.t(), (() -> {:ok, map()} | {:error, term()})) ::
          {:ok, map()} | {:duplicate, map()} | {:error, term()}
  def execute(idempotency_key, operation_fn) do
    case check(idempotency_key) do
      {:ok, :new} ->
        case reserve(idempotency_key) do
          :ok ->
            execute_and_store(idempotency_key, operation_fn)

          {:error, :already_exists} ->
            # Another request is processing — return conflict
            handle_in_flight(idempotency_key)
        end

      {:ok, :processing} ->
        {:error, :request_in_progress}

      {:ok, cached_response} ->
        {:duplicate, cached_response}
    end
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp execute_and_store(idempotency_key, operation_fn) do
    case operation_fn.() do
      {:ok, response} when is_map(response) ->
        store_response(idempotency_key, response)
        {:ok, response}

      {:error, _reason} = error ->
        # Release the key so the operation can be retried
        release(idempotency_key)
        error
    end
  end

  defp handle_in_flight(idempotency_key) do
    # Brief wait then check again
    Process.sleep(100)

    case check(idempotency_key) do
      {:ok, :processing} ->
        {:error, :request_in_progress}

      {:ok, :new} ->
        {:error, :request_in_progress}

      {:ok, cached_response} ->
        {:duplicate, cached_response}
    end
  end

  defp build_key(idempotency_key), do: @key_prefix <> idempotency_key

  defp redis_command(args) do
    Redix.command(:redix_pool_0, args)
  catch
    :exit, reason ->
      Logger.warning("[Idempotency] Redis unavailable: #{inspect(reason)}")
      {:error, :redis_unavailable}
  end
end
