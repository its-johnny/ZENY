defmodule Zeny.TelemetryHandlerTest do
  @moduledoc """
  Unit tests for Zeny.TelemetryHandler.

  Tests cover:
  - handle_request_stop/4 returns :ok and alerts on slow responses (>300ms)
  - handle_endpoint_stop/4 returns :ok and alerts on slow responses
  - handle_ecto_query/4 logs slow queries (>1000ms)
  - handle_oban_job_stop/4 returns :ok for job completion
  - handle_finch_request_stop/4 returns :ok and alerts on slow calls (>500ms)
  - handle_image_job_stop/4 returns :ok for ProcessImage jobs
  - handle_image_job_stop/4 ignores non-ProcessImage jobs
  - handle_image_job_exception/4 logs image_processing_failed for ProcessImage jobs
  - handle_image_job_exception/4 ignores non-ProcessImage jobs
  - attach/0 and attach_image_metrics/0 register telemetry handlers without error

  Requirements: 74.1, 74.2, 74.3, 74.4, 74.5, 28.7, 64.7

  NOTE: Logger level is set to :warning in test.exs, so Logger.info calls are
  suppressed. Tests for info-level logging verify :ok return values and
  non-emission of warning logs. Tests for warning-level logging use capture_log
  to assert the warning message is present.
  """

  use ExUnit.Case, async: true

  import ExUnit.CaptureLog

  alias Zeny.TelemetryHandler

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp native_ms(ms), do: System.convert_time_unit(ms, :millisecond, :native)

  defp fake_conn(opts \\ []) do
    %Plug.Conn{
      method: Keyword.get(opts, :method, "GET"),
      request_path: Keyword.get(opts, :path, "/api/test"),
      status: Keyword.get(opts, :status, 200)
    }
  end

  # ---------------------------------------------------------------------------
  # handle_request_stop/4
  # ---------------------------------------------------------------------------

  describe "handle_request_stop/4" do
    test "returns :ok for normal requests" do
      conn = fake_conn(method: "GET", path: "/api/users", status: 200)

      result =
        TelemetryHandler.handle_request_stop(
          [:phoenix, :router_dispatch, :stop],
          %{duration: native_ms(50)},
          %{conn: conn},
          nil
        )

      assert result == :ok
    end

    test "does not emit slow_response warning for fast requests (<= 300ms)" do
      conn = fake_conn(path: "/api/fast", status: 200)

      log =
        capture_log(fn ->
          TelemetryHandler.handle_request_stop(
            [:phoenix, :router_dispatch, :stop],
            %{duration: native_ms(100)},
            %{conn: conn},
            nil
          )
        end)

      refute log =~ "slow_response"
    end

    test "emits slow_response warning for requests exceeding 300ms" do
      conn = fake_conn(path: "/api/slow", status: 200)

      log =
        capture_log(fn ->
          TelemetryHandler.handle_request_stop(
            [:phoenix, :router_dispatch, :stop],
            %{duration: native_ms(350)},
            %{conn: conn},
            nil
          )
        end)

      assert log =~ "slow_response"
    end

    test "emits slow_response warning for requests exactly at 301ms" do
      conn = fake_conn(path: "/api/borderline", status: 200)

      log =
        capture_log(fn ->
          TelemetryHandler.handle_request_stop(
            [:phoenix, :router_dispatch, :stop],
            %{duration: native_ms(301)},
            %{conn: conn},
            nil
          )
        end)

      assert log =~ "slow_response"
    end

    test "returns :ok when conn metadata is missing" do
      result =
        TelemetryHandler.handle_request_stop(
          [:phoenix, :router_dispatch, :stop],
          %{duration: native_ms(50)},
          %{},
          nil
        )

      assert result == :ok
    end
  end

  # ---------------------------------------------------------------------------
  # handle_endpoint_stop/4
  # ---------------------------------------------------------------------------

  describe "handle_endpoint_stop/4" do
    test "returns :ok for normal endpoint requests" do
      conn = fake_conn(method: "POST", path: "/graphql", status: 200)

      result =
        TelemetryHandler.handle_endpoint_stop(
          [:phoenix, :endpoint, :stop],
          %{duration: native_ms(80)},
          %{conn: conn},
          nil
        )

      assert result == :ok
    end

    test "emits slow_response warning for endpoint requests exceeding 300ms" do
      conn = fake_conn(path: "/graphql", status: 200)

      log =
        capture_log(fn ->
          TelemetryHandler.handle_endpoint_stop(
            [:phoenix, :endpoint, :stop],
            %{duration: native_ms(500)},
            %{conn: conn},
            nil
          )
        end)

      assert log =~ "slow_response"
    end

    test "returns :ok when metadata is missing" do
      result =
        TelemetryHandler.handle_endpoint_stop(
          [:phoenix, :endpoint, :stop],
          %{duration: native_ms(50)},
          %{},
          nil
        )

      assert result == :ok
    end
  end

  # ---------------------------------------------------------------------------
  # handle_ecto_query/4
  # ---------------------------------------------------------------------------

  describe "handle_ecto_query/4" do
    test "does not log warning for fast queries (<= 1000ms)" do
      log =
        capture_log(fn ->
          TelemetryHandler.handle_ecto_query(
            [:zeny, :repo, :query],
            %{total_time: native_ms(200)},
            %{query: "SELECT 1", source: "users"},
            nil
          )
        end)

      refute log =~ "slow_query"
    end

    test "logs slow_query warning for queries exceeding 1000ms" do
      log =
        capture_log(fn ->
          TelemetryHandler.handle_ecto_query(
            [:zeny, :repo, :query],
            %{total_time: native_ms(1500)},
            %{query: "SELECT * FROM events", source: "events"},
            nil
          )
        end)

      assert log =~ "slow_query"
    end

    test "logs slow_query warning for queries at 2000ms" do
      log =
        capture_log(fn ->
          TelemetryHandler.handle_ecto_query(
            [:zeny, :repo, :query],
            %{total_time: native_ms(2000)},
            %{query: "SELECT * FROM users", source: "users"},
            nil
          )
        end)

      assert log =~ "slow_query"
    end

    test "returns :ok when total_time is missing" do
      result =
        TelemetryHandler.handle_ecto_query(
          [:zeny, :repo, :query],
          %{},
          %{},
          nil
        )

      assert result == :ok
    end
  end

  # ---------------------------------------------------------------------------
  # handle_oban_job_stop/4
  # ---------------------------------------------------------------------------

  describe "handle_oban_job_stop/4" do
    test "returns :ok for job completion" do
      job = %Oban.Job{
        worker: "Elixir.Zeny.Workers.SendEmailWorker",
        args: %{"type" => "welcome"},
        attempt: 1,
        queue: "emails"
      }

      result =
        TelemetryHandler.handle_oban_job_stop(
          [:oban, :job, :stop],
          %{duration: native_ms(100)},
          %{job: job},
          nil
        )

      assert result == :ok
    end

    test "returns :ok when job metadata is missing" do
      result =
        TelemetryHandler.handle_oban_job_stop(
          [:oban, :job, :stop],
          %{duration: native_ms(100)},
          %{},
          nil
        )

      assert result == :ok
    end
  end

  # ---------------------------------------------------------------------------
  # handle_finch_request_stop/4
  # ---------------------------------------------------------------------------

  describe "handle_finch_request_stop/4" do
    test "returns :ok for fast external requests" do
      result =
        TelemetryHandler.handle_finch_request_stop(
          [:finch, :request, :stop],
          %{duration: native_ms(100)},
          %{name: Zeny.Finch, host: "api.example.com"},
          nil
        )

      assert result == :ok
    end

    test "does not emit warning for fast external calls (<= 500ms)" do
      log =
        capture_log(fn ->
          TelemetryHandler.handle_finch_request_stop(
            [:finch, :request, :stop],
            %{duration: native_ms(200)},
            %{name: Zeny.Finch, host: "api.example.com"},
            nil
          )
        end)

      refute log =~ "slow_external_call"
    end

    test "emits slow_external_call warning for calls exceeding 500ms" do
      log =
        capture_log(fn ->
          TelemetryHandler.handle_finch_request_stop(
            [:finch, :request, :stop],
            %{duration: native_ms(600)},
            %{name: Zeny.Finch, host: "slow-api.example.com"},
            nil
          )
        end)

      assert log =~ "slow_external_call"
    end

    test "returns :ok when metadata is missing" do
      result =
        TelemetryHandler.handle_finch_request_stop(
          [:finch, :request, :stop],
          %{duration: native_ms(100)},
          %{},
          nil
        )

      assert result == :ok
    end
  end

  # ---------------------------------------------------------------------------
  # handle_image_job_stop/4
  # ---------------------------------------------------------------------------

  describe "handle_image_job_stop/4" do
    test "returns :ok for ProcessImage user avatar jobs" do
      duration_native = System.convert_time_unit(150, :millisecond, :native)

      job = %Oban.Job{
        worker: "Elixir.Zeny.Workers.ProcessImage",
        args: %{"user_id" => "user-123", "source_key" => "avatars/user-123/orig"},
        attempt: 1,
        queue: "images"
      }

      result =
        TelemetryHandler.handle_image_job_stop(
          [:oban, :job, :stop],
          %{duration: duration_native},
          %{job: job},
          nil
        )

      assert result == :ok
    end

    test "returns :ok for ProcessImage company logo jobs" do
      duration_native = System.convert_time_unit(200, :millisecond, :native)

      job = %Oban.Job{
        worker: "Elixir.Zeny.Workers.ProcessImage",
        args: %{
          "resource_type" => "company_logo",
          "company_id" => "company-456",
          "source_key" => "logos/company-456/orig"
        },
        attempt: 1,
        queue: "images"
      }

      result =
        TelemetryHandler.handle_image_job_stop(
          [:oban, :job, :stop],
          %{duration: duration_native},
          %{job: job},
          nil
        )

      assert result == :ok
    end

    test "ignores jobs from other workers" do
      duration_native = System.convert_time_unit(50, :millisecond, :native)

      job = %Oban.Job{
        worker: "Elixir.Zeny.Workers.SendEmailWorker",
        args: %{"type" => "welcome"},
        attempt: 1,
        queue: "emails"
      }

      result =
        TelemetryHandler.handle_image_job_stop(
          [:oban, :job, :stop],
          %{duration: duration_native},
          %{job: job},
          nil
        )

      assert result == :ok
    end

    test "returns :ok for events without job metadata" do
      result =
        TelemetryHandler.handle_image_job_stop(
          [:oban, :job, :stop],
          %{duration: 1000},
          %{},
          nil
        )

      assert result == :ok
    end
  end

  # ---------------------------------------------------------------------------
  # handle_image_job_exception/4
  # ---------------------------------------------------------------------------

  describe "handle_image_job_exception/4" do
    test "logs image_processing_failed for ProcessImage user avatar jobs" do
      job = %Oban.Job{
        worker: "Elixir.Zeny.Workers.ProcessImage",
        args: %{"user_id" => "user-123", "source_key" => "avatars/user-123/orig"},
        attempt: 2,
        queue: "images"
      }

      log =
        capture_log(fn ->
          TelemetryHandler.handle_image_job_exception(
            [:oban, :job, :exception],
            %{},
            %{job: job, kind: :error, reason: :download_failed},
            nil
          )
        end)

      assert log =~ "image_processing_failed"
      assert log =~ "user_avatar"
    end

    test "logs image_processing_failed for ProcessImage company logo jobs" do
      job = %Oban.Job{
        worker: "Elixir.Zeny.Workers.ProcessImage",
        args: %{
          "resource_type" => "company_logo",
          "company_id" => "company-456",
          "source_key" => "logos/company-456/orig"
        },
        attempt: 3,
        queue: "images"
      }

      log =
        capture_log(fn ->
          TelemetryHandler.handle_image_job_exception(
            [:oban, :job, :exception],
            %{},
            %{job: job, kind: :error, reason: :upload_failed},
            nil
          )
        end)

      assert log =~ "image_processing_failed"
      assert log =~ "company_logo"
    end

    test "ignores exceptions from other workers" do
      job = %Oban.Job{
        worker: "Elixir.Zeny.Workers.SendEmailWorker",
        args: %{"type" => "welcome"},
        attempt: 1,
        queue: "emails"
      }

      log =
        capture_log(fn ->
          TelemetryHandler.handle_image_job_exception(
            [:oban, :job, :exception],
            %{},
            %{job: job, kind: :error, reason: :smtp_error},
            nil
          )
        end)

      refute log =~ "image_processing_failed"
    end

    test "returns :ok for events without job metadata" do
      result =
        TelemetryHandler.handle_image_job_exception(
          [:oban, :job, :exception],
          %{},
          %{},
          nil
        )

      assert result == :ok
    end
  end

  # ---------------------------------------------------------------------------
  # attach/0 and attach_image_metrics/0
  # ---------------------------------------------------------------------------

  describe "attach/0" do
    test "attaches all handlers without raising" do
      # Detach all handlers first to avoid conflicts
      :telemetry.detach("zeny-phoenix-endpoint-stop")
      :telemetry.detach("zeny-phoenix-request-stop")
      :telemetry.detach("zeny-ecto-query")
      :telemetry.detach("zeny-oban-job-stop")
      :telemetry.detach("zeny-oban-job-exception")
      :telemetry.detach("zeny-finch-request-stop")
      :telemetry.detach("zeny-finch-request-exception")
      :telemetry.detach("zeny-image-processing-stop")
      :telemetry.detach("zeny-image-processing-exception")
      :telemetry.detach("zeny-cache-hit")
      :telemetry.detach("zeny-cache-miss")
      :telemetry.detach("zeny-cache-error")
      :telemetry.detach("zeny-cache-memory")
      :telemetry.detach("zeny-cache-keyspace")

      assert :ok = TelemetryHandler.attach()
    end
  end

  describe "attach_image_metrics/0" do
    test "attaches handlers without raising" do
      # Detach first in case they were already attached by a previous test run
      :telemetry.detach("zeny-image-processing-stop")
      :telemetry.detach("zeny-image-processing-exception")

      assert :ok = TelemetryHandler.attach_image_metrics()
    end
  end

  # ---------------------------------------------------------------------------
  # handle_cache_memory/4
  # ---------------------------------------------------------------------------

  describe "handle_cache_memory/4" do
    test "returns :ok for valid memory measurements" do
      result =
        TelemetryHandler.handle_cache_memory(
          [:zeny, :cache, :memory],
          %{used_bytes: 1_048_576, used_rss_bytes: 2_097_152, used_peak_bytes: 3_145_728},
          %{},
          nil
        )

      assert result == :ok
    end

    test "returns :ok when measurements are missing" do
      result =
        TelemetryHandler.handle_cache_memory(
          [:zeny, :cache, :memory],
          %{},
          %{},
          nil
        )

      assert result == :ok
    end
  end

  # ---------------------------------------------------------------------------
  # handle_cache_keyspace/4
  # ---------------------------------------------------------------------------

  describe "handle_cache_keyspace/4" do
    test "returns :ok for valid keyspace size" do
      result =
        TelemetryHandler.handle_cache_keyspace(
          [:zeny, :cache, :keyspace],
          %{size: 42},
          %{},
          nil
        )

      assert result == :ok
    end

    test "returns :ok when measurements are missing" do
      result =
        TelemetryHandler.handle_cache_keyspace(
          [:zeny, :cache, :keyspace],
          %{},
          %{},
          nil
        )

      assert result == :ok
    end
  end
end
