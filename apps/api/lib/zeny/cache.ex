defmodule Zeny.Cache do
  @moduledoc """
  Redis-backed cache module supporting get/set/delete/invalidate operations
  and a cache-aside (fetch) pattern.

  Uses a pool of Redix connections named `:redix_pool_0` through
  `:redix_pool_N` (pool size configurable via `:pool_size` in `:redis` config).

  Supports:
  - Requirements 17.6: distributed caching across API instances via Redis
  - Requirements 28.1: sub-300ms response times via cache-aside pattern
  - Requirements 57.1: session/cache management
  """

  require Logger

  @pool_size 5
  @default_ttl 300

  # ---------------------------------------------------------------------------
  # Supervision
  # ---------------------------------------------------------------------------

  @doc """
  Returns a list of child specs for the Redix connection pool.
  Call this from `Zeny.Application.start/2`.
  """
  def child_spec do
    config = Application.get_env(:zeny, :redis, [])
    pool_size = Keyword.get(config, :pool_size, @pool_size)

    for i <- 0..(pool_size - 1) do
      opts = redis_opts(config) ++ [name: pool_name(i)]

      %{
        id: {Redix, i},
        start: {Redix, :start_link, [opts]},
        type: :worker,
        restart: :permanent
      }
    end
  end

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc """
  Gets a value from the cache.

  Returns `{:ok, value}` on hit, `{:error, :not_found}` on miss.
  """
  @spec get(String.t()) :: {:ok, term()} | {:error, :not_found}
  def get(key) do
    case command(["GET", key]) do
      {:ok, nil} ->
        :telemetry.execute([:zeny, :cache, :miss], %{count: 1}, %{key: key})
        {:error, :not_found}

      {:ok, value} ->
        :telemetry.execute([:zeny, :cache, :hit], %{count: 1}, %{key: key})
        {:ok, deserialize(value)}

      {:error, reason} ->
        Logger.warning("Cache GET failed for key=#{key}: #{inspect(reason)}")
        :telemetry.execute([:zeny, :cache, :error], %{count: 1}, %{
          key: key,
          reason: reason,
          operation: :get
        })
        {:error, :not_found}
    end
  end

  @doc """
  Sets a value in the cache with an optional TTL in seconds.

  Returns `:ok` or `{:error, reason}`.
  """
  @spec set(String.t(), term(), pos_integer()) :: :ok | {:error, term()}
  def set(key, value, ttl \\ @default_ttl) do
    serialized = serialize(value)

    case command(["SET", key, serialized, "EX", to_string(ttl)]) do
      {:ok, _} -> :ok
      {:error, reason} ->
        Logger.warning("Cache SET failed for key=#{key}: #{inspect(reason)}")
        :telemetry.execute([:zeny, :cache, :error], %{count: 1}, %{
          key: key,
          reason: reason,
          operation: :set
        })
        {:error, reason}
    end
  end

  @doc """
  Deletes a key from the cache.

  Returns `:ok`.
  """
  @spec delete(String.t()) :: :ok
  def delete(key) do
    case command(["DEL", key]) do
      {:ok, _} -> :ok
      {:error, reason} ->
        Logger.warning("Cache DEL failed for key=#{key}: #{inspect(reason)}")
        :telemetry.execute([:zeny, :cache, :error], %{count: 1}, %{
          key: key,
          reason: reason,
          operation: :delete
        })
        :ok
    end
  end

  @doc """
  Invalidates all keys matching a glob pattern using SCAN + DEL.

  Returns `:ok`.
  """
  @spec invalidate_pattern(String.t()) :: :ok
  def invalidate_pattern(pattern) do
    scan_and_delete(pattern, "0")
    :ok
  end

  @doc """
  Cache-aside pattern: returns cached value if present, otherwise calls `fun/0`,
  caches the result with `ttl`, and returns it.

  Returns `{:ok, value}`.
  """
  @spec fetch(String.t(), pos_integer(), (-> term())) :: {:ok, term()}
  def fetch(key, ttl \\ @default_ttl, fun) do
    case get(key) do
      {:ok, value} ->
        {:ok, value}

      {:error, :not_found} ->
        value = fun.()
        set(key, value, ttl)
        {:ok, value}
    end
  end

  @doc """
  Returns Redis memory and keyspace size metrics.

  Executes `INFO memory` and `DBSIZE` commands against Redis and returns a map
  with the following keys:

  - `:used_memory_bytes` — bytes currently allocated by Redis
  - `:used_memory_rss_bytes` — bytes allocated by Redis as seen by the OS
  - `:used_memory_peak_bytes` — peak memory usage in bytes
  - `:keyspace_size` — total number of keys in the current database

  Returns `{:ok, metrics_map}` on success or `{:error, reason}` on failure.

  Requirements: 57.7
  """
  @spec memory_stats() :: {:ok, map()} | {:error, term()}
  def memory_stats do
    with {:ok, info_raw} <- command(["INFO", "memory"]),
         {:ok, dbsize} <- command(["DBSIZE"]) do
      stats = parse_info_memory(info_raw)

      {:ok,
       %{
         used_memory_bytes: Map.get(stats, "used_memory", 0),
         used_memory_rss_bytes: Map.get(stats, "used_memory_rss", 0),
         used_memory_peak_bytes: Map.get(stats, "used_memory_peak", 0),
         keyspace_size: dbsize
       }}
    else
      {:error, reason} ->
        Logger.warning("Cache memory_stats failed: #{inspect(reason)}")
        {:error, reason}
    end
  catch
    :exit, reason ->
      Logger.warning("Cache memory_stats exit: #{inspect(reason)}")
      {:error, {:exit, reason}}
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp scan_and_delete(pattern, cursor), do: scan_and_delete(pattern, cursor, true)

  defp scan_and_delete(_pattern, "0", false), do: :ok

  defp scan_and_delete(pattern, cursor, _first?) do
    case command(["SCAN", cursor, "MATCH", pattern, "COUNT", "100"]) do
      {:ok, [next_cursor, keys]} ->
        unless keys == [] do
          command(["DEL" | keys])
        end

        scan_and_delete(pattern, next_cursor, false)

      {:error, reason} ->
        Logger.warning("Cache SCAN failed for pattern=#{pattern}: #{inspect(reason)}")
        :ok
    end
  end

  defp command(args) do
    Redix.command(random_pool_name(), args)
  end

  defp random_pool_name do
    config = Application.get_env(:zeny, :redis, [])
    pool_size = Keyword.get(config, :pool_size, @pool_size)
    index = :rand.uniform(pool_size) - 1
    pool_name(index)
  end

  defp pool_name(index), do: :"redix_pool_#{index}"

  defp serialize(value), do: :erlang.term_to_binary(value) |> Base.encode64()

  defp deserialize(value) do
    value
    |> Base.decode64!()
    |> :erlang.binary_to_term([:safe])
  end

  defp redis_opts(config) do
    case Keyword.get(config, :url) do
      nil ->
        [
          host: Keyword.get(config, :host, "localhost"),
          port: Keyword.get(config, :port, 6379),
          database: Keyword.get(config, :database, 0)
        ]

      url ->
        [url: url]
    end
  end

  # Parses the Redis `INFO memory` bulk string into a map of string key → integer value.
  # Only numeric fields are included; non-numeric values are skipped.
  defp parse_info_memory(raw) when is_binary(raw) do
    raw
    |> String.split("\r\n", trim: true)
    |> Enum.reject(&String.starts_with?(&1, "#"))
    |> Enum.reduce(%{}, fn line, acc ->
      parse_info_line(line, acc)
    end)
  end

  defp parse_info_memory(_), do: %{}

  defp parse_info_line(line, acc) do
    case String.split(line, ":", parts: 2) do
      [k, v] ->
        case Integer.parse(String.trim(v)) do
          {int_val, _} -> Map.put(acc, String.trim(k), int_val)
          :error -> acc
        end

      _ ->
        acc
    end
  end
end
