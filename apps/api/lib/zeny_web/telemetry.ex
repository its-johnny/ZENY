defmodule ZenyWeb.Telemetry do
  @moduledoc """
  Telemetry supervisor for ZENY.

  Starts:
  - A telemetry_poller that emits VM health metrics every 10 seconds and
    checks alerting thresholds (Req 74.4, 74.5).
  - A TelemetryMetricsPrometheus.Core reporter that exposes all metrics at
    port 9568 for Prometheus scraping (Req 74.1–74.6).

  The `metrics/0` function is also consumed by Phoenix LiveDashboard at
  `/dev/dashboard` in development, providing real-time charts for:
  - Response time percentiles (p50, p95, p99) — Req 74.1
  - Database query performance — Req 74.2
  - External service call latency (Finch) — Req 74.3
  - VM memory and CPU run queue — Req 74.4
  - Cache hit/miss rates — Req 74.6
  - Oban job performance — Req 74.4

  For production dashboards, see:
  - Grafana: infrastructure/docker/grafana/provisioning/dashboards/zeny-performance.json
  - Prometheus alerts: infrastructure/docker/prometheus/alerts.yml
  """

  use Supervisor
  import Telemetry.Metrics

  def start_link(arg) do
    Supervisor.start_link(__MODULE__, arg, name: __MODULE__)
  end

  @impl true
  def init(_arg) do
    children = [
      # Telemetry poller will execute the given period measurements
      # every 10_000ms. Learn more here: https://hexdocs.pm/telemetry_metrics
      {:telemetry_poller, measurements: periodic_measurements(), period: 10_000},
      # Prometheus metrics reporter (scrape endpoint on port 9568)
      {TelemetryMetricsPrometheus.Core, metrics: ZenyWeb.Metrics.metrics(), port: 9568}
    ]

    Supervisor.init(children, strategy: :one_for_one)
  end

  @doc """
  Returns the list of Telemetry.Metrics definitions consumed by Phoenix
  LiveDashboard at `/dev/dashboard`.

  Covers all performance monitoring requirements:
  - Req 74.1: Phoenix endpoint and router dispatch metrics
  - Req 74.2: Ecto/database query performance
  - Req 74.3: External service call latency (Finch)
  - Req 74.4: VM memory and CPU run queue
  - Req 74.6: Cache hit/miss rates
  """
  def metrics do
    [
      # -----------------------------------------------------------------------
      # Phoenix Metrics — response time percentiles (Req 74.1)
      # -----------------------------------------------------------------------
      summary("phoenix.endpoint.start.system_time",
        unit: {:native, :millisecond}
      ),
      summary("phoenix.endpoint.stop.duration",
        unit: {:native, :millisecond}
      ),
      summary("phoenix.router_dispatch.start.system_time",
        tags: [:route],
        unit: {:native, :millisecond}
      ),
      summary("phoenix.router_dispatch.exception.duration",
        tags: [:route],
        unit: {:native, :millisecond}
      ),
      summary("phoenix.router_dispatch.stop.duration",
        tags: [:route],
        unit: {:native, :millisecond}
      ),
      summary("phoenix.socket_connected.duration",
        unit: {:native, :millisecond}
      ),
      summary("phoenix.channel_join.duration",
        unit: {:native, :millisecond}
      ),
      summary("phoenix.channel_handled_in.duration",
        tags: [:event],
        unit: {:native, :millisecond}
      ),

      # -----------------------------------------------------------------------
      # Database Metrics — query performance (Req 74.2)
      # -----------------------------------------------------------------------
      summary("zeny.repo.query.total_time",
        unit: {:native, :millisecond},
        description: "The sum of the other measurements"
      ),
      summary("zeny.repo.query.decode_time",
        unit: {:native, :millisecond},
        description: "The time spent decoding the data received from the database"
      ),
      summary("zeny.repo.query.query_time",
        unit: {:native, :millisecond},
        description: "The time spent executing the query"
      ),
      summary("zeny.repo.query.queue_time",
        unit: {:native, :millisecond},
        description: "The time spent waiting for a database connection"
      ),
      summary("zeny.repo.query.idle_time",
        unit: {:native, :millisecond},
        description: "The time the connection spent waiting before being checked out for the query"
      ),

      # -----------------------------------------------------------------------
      # External Service Latency — Finch HTTP client (Req 74.3)
      # -----------------------------------------------------------------------
      summary("finch.request.stop.duration",
        unit: {:native, :millisecond},
        description: "External HTTP service call duration"
      ),

      # -----------------------------------------------------------------------
      # VM Metrics — memory and CPU (Req 74.4)
      # -----------------------------------------------------------------------
      summary("vm.memory.total", unit: {:byte, :kilobyte}),
      summary("vm.total_run_queue_lengths.total"),
      summary("vm.total_run_queue_lengths.cpu"),
      summary("vm.total_run_queue_lengths.io"),

      # Custom VM health metrics emitted by check_vm_health/0 (Req 74.4)
      last_value("zeny.vm.memory.total",
        unit: {:byte, :megabyte},
        description: "Total VM memory usage in megabytes"
      ),
      last_value("zeny.vm.run_queue.total",
        description: "Total run queue length"
      ),

      # -----------------------------------------------------------------------
      # Cache Metrics — hit/miss rates (Req 74.6)
      # -----------------------------------------------------------------------
      counter("zeny.cache.hit.count",
        description: "Total Redis cache hits"
      ),
      counter("zeny.cache.miss.count",
        description: "Total Redis cache misses"
      ),
      counter("zeny.cache.error.count",
        description: "Total cache errors"
      ),
      last_value("zeny.cache.stats.hit_rate",
        description: "Cache hit rate (rolling window, 0.0–1.0)"
      ),

      # Cache memory and size metrics (Req 57.7)
      last_value("zeny.cache.memory.used_bytes",
        description: "Redis used memory in bytes"
      ),
      last_value("zeny.cache.memory.used_rss_bytes",
        description: "Redis used memory RSS in bytes"
      ),
      last_value("zeny.cache.memory.used_peak_bytes",
        description: "Redis peak memory usage in bytes"
      ),
      last_value("zeny.cache.keyspace.size",
        description: "Total number of keys in the Redis database"
      ),

      # -----------------------------------------------------------------------
      # GraphQL Metrics
      # -----------------------------------------------------------------------
      counter("zeny.graphql.error.count",
        tags: [:operation, :error_type],
        description: "Total GraphQL errors"
      ),

      # -----------------------------------------------------------------------
      # Oban Metrics — background job performance (Req 74.4)
      # -----------------------------------------------------------------------
      summary("oban.job.start.system_time",
        unit: {:native, :millisecond}
      ),
      summary("oban.job.stop.duration",
        tags: [:worker],
        unit: {:native, :millisecond}
      ),
      summary("oban.job.exception.duration",
        tags: [:worker],
        unit: {:native, :millisecond}
      )
    ]
  end

  defp periodic_measurements do
    [
      # Emit VM memory and scheduler metrics every 10 seconds.
      # These are consumed by the metrics/0 definitions above and also checked
      # for alerting thresholds in check_vm_health/0.
      # Requirements: 74.4, 74.5
      {__MODULE__, :check_vm_health, []},
      # Emit cache hit-rate stats every 10 seconds and alert on degradation.
      # Requirements: 57.7
      {__MODULE__, :check_cache_health, []},
      # Emit cache memory and size stats every 10 seconds.
      # Requirements: 57.7
      {__MODULE__, :check_cache_memory, []}
    ]
  end

  @doc """
  Periodic measurement that emits VM memory and run-queue telemetry events and
  logs alerts when thresholds are exceeded.

  - Memory alert threshold: 1 GB (1_073_741_824 bytes) — Req 74.4, 74.5
  - Run-queue alert threshold: 10 — Req 74.4, 74.5
  """
  def check_vm_health do
    memory_bytes = :erlang.memory(:total)
    run_queue = :erlang.statistics(:run_queue)

    :telemetry.execute([:zeny, :vm, :memory], %{total: memory_bytes}, %{})
    :telemetry.execute([:zeny, :vm, :run_queue], %{total: run_queue}, %{})

    if memory_bytes > 1_073_741_824 do
      require Logger

      Logger.warning("high_memory_usage",
        memory_bytes: memory_bytes,
        memory_mb: div(memory_bytes, 1_048_576),
        alert: :high_memory
      )
    end

    if run_queue > 10 do
      require Logger

      Logger.warning("high_cpu_usage",
        run_queue: run_queue,
        alert: :high_cpu
      )
    end
  end

  @doc """
  Periodic measurement that reads cache hit/miss counters from `:persistent_term`,
  computes the hit rate, emits a `[:zeny, :cache, :stats]` telemetry event, and
  logs a warning when the hit rate drops below 50%.

  Resets the counters after each read to provide a rolling window view.

  Requirements: 57.7
  """
  def check_cache_health do
    cache_counters_key = {Zeny.Cache, :counters}

    case :persistent_term.get(cache_counters_key, nil) do
      nil ->
        :ok

      counters ->
        hits = :counters.get(counters, 1)
        misses = :counters.get(counters, 2)

        # Reset counters for next window
        :counters.put(counters, 1, 0)
        :counters.put(counters, 2, 0)

        total = hits + misses

        hit_rate =
          if total > 0 do
            hits / total
          else
            1.0
          end

        :telemetry.execute([:zeny, :cache, :stats], %{hit_rate: hit_rate}, %{
          hits: hits,
          misses: misses
        })

        # Alert when hit rate drops below 50% (Req 57.7)
        if total > 0 and hit_rate < 0.5 do
          require Logger

          Logger.warning("low_cache_hit_rate",
            hit_rate: Float.round(hit_rate, 3),
            hits: hits,
            misses: misses,
            alert: :low_cache_hit_rate
          )
        end
    end
  end

  @doc """
  Periodic measurement that queries Redis for memory and keyspace size metrics,
  emits telemetry events for Prometheus, and logs a warning if Redis is
  unreachable (cache connection failure alert).

  Requirements: 57.7
  """
  def check_cache_memory do
    case Zeny.Cache.memory_stats() do
      {:ok, stats} ->
        :telemetry.execute([:zeny, :cache, :memory], %{
          used_bytes: stats.used_memory_bytes,
          used_rss_bytes: stats.used_memory_rss_bytes,
          used_peak_bytes: stats.used_memory_peak_bytes
        }, %{})

        :telemetry.execute([:zeny, :cache, :keyspace], %{size: stats.keyspace_size}, %{})

      {:error, reason} ->
        require Logger

        Logger.warning("cache_connection_failure",
          reason: inspect(reason),
          alert: :cache_connection_failure
        )
    end
  end
end
