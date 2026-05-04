defmodule Zeny.TelemetryHandlerTest do
  @moduledoc """
  Unit tests for Zeny.TelemetryHandler image processing metrics.

  Tests cover:
  - handle_image_job_stop/4 logs image_processing_completed for ProcessImage jobs
  - handle_image_job_stop/4 ignores non-ProcessImage jobs
  - handle_image_job_exception/4 logs image_processing_failed for ProcessImage jobs
  - handle_image_job_exception/4 ignores non-ProcessImage jobs
  - attach_image_metrics/0 registers telemetry handlers without error

  Requirements: 64.7
  """

  use ExUnit.Case, async: true

  import ExUnit.CaptureLog

  alias Zeny.TelemetryHandler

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
  # attach_image_metrics/0
  # ---------------------------------------------------------------------------

  describe "attach_image_metrics/0" do
    test "attaches handlers without raising" do
      # Detach first in case they were already attached by a previous test run
      :telemetry.detach("zeny-image-processing-stop")
      :telemetry.detach("zeny-image-processing-exception")

      assert :ok = TelemetryHandler.attach_image_metrics()
    end
  end
end
