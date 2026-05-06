defmodule ZenyWeb.Telemetry do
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

  def metrics do
    [
      # Phoenix Metrics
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

      # Database Metrics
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

      # VM Metrics
      summary("vm.memory.total", unit: {:byte, :kilobyte}),
      summary("vm.total_run_queue_lengths.total"),
      summary("vm.total_run_queue_lengths.cpu"),
      summary("vm.total_run_queue_lengths.io"),

      # Custom VM health metrics emitted by check_vm_health/0
      # Requirements: 74.4
      last_value("zeny.vm.memory.total",
        unit: {:byte, :megabyte},
        description: "Total VM memory usage in megabytes"
      ),
      last_value("zeny.vm.run_queue.total",
        description: "Total run queue length"
      ),

      # Oban Metrics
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
      {__MODULE__, :check_vm_health, []}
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
    run_queue = :erlang.statistics(:total_run_queue_lengths) |> elem(0)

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
end
