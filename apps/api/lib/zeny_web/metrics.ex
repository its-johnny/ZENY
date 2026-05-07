defmodule ZenyWeb.Metrics do
  @moduledoc """
  Defines Telemetry.Metrics metrics for Prometheus reporting.

  Includes:
  - HTTP request counters and duration distributions
  - Database query performance distributions (Req 74.2)
  - External service call latency distributions (Req 74.3)
  - VM memory and CPU metrics (Req 74.4)
  - Cache hit/miss counters for cache hit rate dashboards (Req 74.6)
  - GraphQL error counters
  """

  import Telemetry.Metrics

  def metrics do
    [
      # http_requests_total - counter by method, route, status
      counter("phoenix.router_dispatch.stop.duration",
        tags: [:method, :route, :status],
        tag_values: &request_tags/1,
        description: "Total HTTP requests"
      ),
      # http_request_duration - distribution in ms (p50, p95, p99 via buckets)
      # Requirements: 74.1
      distribution("phoenix.router_dispatch.stop.duration",
        unit: {:native, :millisecond},
        tags: [:method, :route],
        tag_values: &request_tags/1,
        description: "HTTP request duration in milliseconds",
        reporter_options: [buckets: [10, 50, 100, 200, 300, 500, 1000, 2000]]
      ),
      # Phoenix endpoint duration (all requests, including unmatched routes)
      # Requirements: 74.1
      distribution("phoenix.endpoint.stop.duration",
        unit: {:native, :millisecond},
        description: "Phoenix endpoint duration in milliseconds",
        reporter_options: [buckets: [10, 50, 100, 200, 300, 500, 1000, 2000]]
      ),
      # active_connections - last_value from VM
      last_value("vm.total_run_queue_lengths.total",
        description: "Total run queue length (proxy for active connections)"
      ),
      # graphql_errors - counter
      counter("zeny.graphql.error.count",
        tags: [:operation, :error_type],
        description: "Total GraphQL errors"
      ),

      # Database query performance distribution
      # Requirements: 74.2
      distribution("zeny.repo.query.total_time",
        unit: {:native, :millisecond},
        description: "Database query total time distribution in milliseconds",
        reporter_options: [buckets: [10, 50, 100, 200, 500, 1000, 2000, 5000]]
      ),

      # External service call latency distribution (Finch)
      # Requirements: 74.3
      distribution("finch.request.stop.duration",
        unit: {:native, :millisecond},
        description: "External HTTP service call duration in milliseconds",
        reporter_options: [buckets: [50, 100, 200, 500, 1000, 2000, 5000]]
      ),

      # VM memory and CPU usage
      # Requirements: 74.4
      last_value("zeny.vm.memory.total",
        unit: {:byte, :megabyte},
        description: "Total VM memory usage in megabytes"
      ),
      last_value("zeny.vm.run_queue.total",
        description: "Total run queue length"
      ),

      # Oban background job performance distribution (successful completions)
      # Requirements: 74.4
      distribution("oban.job.stop.duration",
        unit: {:native, :millisecond},
        tags: [:worker],
        description: "Oban background job duration in milliseconds",
        reporter_options: [buckets: [10, 50, 100, 500, 1000, 5000, 30_000]]
      ),
      # Oban jobs that raised an unhandled exception (separate telemetry event)
      distribution("oban.job.exception.duration",
        unit: {:native, :millisecond},
        tags: [:worker],
        description: "Oban background job exception duration in milliseconds",
        reporter_options: [buckets: [10, 50, 100, 500, 1000, 5000, 30_000]]
      ),

      # Cache hit/miss counters for cache hit rate dashboards
      # Requirements: 74.6
      counter("zeny.cache.hit.count",
        description: "Total cache hits"
      ),
      counter("zeny.cache.miss.count",
        description: "Total cache misses"
      ),
      counter("zeny.cache.error.count",
        description: "Total cache errors"
      ),
      last_value("zeny.cache.stats.hit_rate",
        description: "Cache hit rate (rolling window, 0.0–1.0)"
      ),

      # Cache memory and keyspace size metrics (Req 57.7)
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
      )
    ]
  end

  defp request_tags(%{conn: conn}) do
    %{
      method: conn.method,
      route:
        Phoenix.Router.route_info(ZenyWeb.Router, conn.method, conn.request_path, conn.host)
        |> Map.get(:route, conn.request_path),
      status: conn.status
    }
  end

  defp request_tags(_), do: %{method: "unknown", route: "unknown", status: 0}
end
