defmodule ZenyWeb.Metrics do
  @moduledoc "Defines Telemetry.Metrics metrics for Prometheus reporting."

  import Telemetry.Metrics

  def metrics do
    [
      # http_requests_total - counter by method, route, status
      counter("phoenix.router_dispatch.stop.duration",
        tags: [:method, :route, :status],
        tag_values: &request_tags/1,
        description: "Total HTTP requests"
      ),
      # http_request_duration - distribution in ms
      distribution("phoenix.router_dispatch.stop.duration",
        unit: {:native, :millisecond},
        tags: [:method, :route],
        tag_values: &request_tags/1,
        description: "HTTP request duration in milliseconds",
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
