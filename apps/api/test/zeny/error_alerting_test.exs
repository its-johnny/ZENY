defmodule Zeny.ErrorAlertingTest do
  @moduledoc """
  Unit tests for Zeny.ErrorAlerting.

  Covers critical-error detection and error-rate monitoring. In test env,
  Sentry is disabled so all Sentry calls fall back to Logger.

  Requirements: 53.6
  """

  use ExUnit.Case, async: false

  import ExUnit.CaptureLog

  alias Zeny.ErrorAlerting

  # ---------------------------------------------------------------------------
  # critical_error_types/0
  # ---------------------------------------------------------------------------

  describe "critical_error_types/0" do
    test "returns a non-empty list of atoms" do
      types = ErrorAlerting.critical_error_types()
      assert is_list(types)
      assert length(types) > 0
      assert Enum.all?(types, &is_atom/1)
    end

    test "includes :db_connection_error" do
      assert :db_connection_error in ErrorAlerting.critical_error_types()
    end

    test "includes :payment_error" do
      assert :payment_error in ErrorAlerting.critical_error_types()
    end

    test "includes :auth_failure_spike" do
      assert :auth_failure_spike in ErrorAlerting.critical_error_types()
    end

    test "includes :data_corruption" do
      assert :data_corruption in ErrorAlerting.critical_error_types()
    end

    test "includes :encryption_failure" do
      assert :encryption_failure in ErrorAlerting.critical_error_types()
    end
  end

  # ---------------------------------------------------------------------------
  # alert_if_critical/2
  # ---------------------------------------------------------------------------

  describe "alert_if_critical/2" do
    test "returns :ok for critical error types" do
      exception = %RuntimeError{message: "DB connection lost"}
      assert :ok = ErrorAlerting.alert_if_critical(:db_connection_error, exception)
    end

    test "logs for critical error type :db_connection_error" do
      exception = %RuntimeError{message: "DB connection lost"}

      log =
        capture_log(fn ->
          ErrorAlerting.alert_if_critical(:db_connection_error, exception)
        end)

      assert log =~ "db_connection_error"
    end

    test "logs for critical error type :payment_error" do
      exception = %RuntimeError{message: "Stripe timeout"}

      log =
        capture_log(fn ->
          ErrorAlerting.alert_if_critical(:payment_error, exception)
        end)

      assert log =~ "payment_error"
    end

    test "logs for critical error type :auth_failure_spike" do
      exception = %RuntimeError{message: "Too many auth failures"}

      log =
        capture_log(fn ->
          ErrorAlerting.alert_if_critical(:auth_failure_spike, exception)
        end)

      assert log =~ "auth_failure_spike"
    end

    test "returns :ok for non-critical error types" do
      exception = %RuntimeError{message: "minor issue"}
      assert :ok = ErrorAlerting.alert_if_critical(:not_critical, exception)
    end

    test "is a no-op (no log) for non-critical error types" do
      exception = %RuntimeError{message: "minor issue"}

      log =
        capture_log(fn ->
          ErrorAlerting.alert_if_critical(:not_critical, exception)
        end)

      refute log =~ "Critical error"
      refute log =~ "not_critical"
    end

    test "is a no-op for unknown atom error types" do
      exception = %RuntimeError{message: "unknown"}

      log =
        capture_log(fn ->
          ErrorAlerting.alert_if_critical(:some_unknown_error, exception)
        end)

      assert log == ""
    end
  end

  # ---------------------------------------------------------------------------
  # check_error_rate/2
  # ---------------------------------------------------------------------------

  describe "check_error_rate/2" do
    test "returns :ok when rate is below threshold" do
      assert :ok = ErrorAlerting.check_error_rate({10, 60})
    end

    test "is silent (no log) when rate is below threshold" do
      log =
        capture_log(fn ->
          ErrorAlerting.check_error_rate({10, 60})
        end)

      refute log =~ "High error rate"
    end

    test "returns :ok when rate exceeds threshold" do
      assert :ok = ErrorAlerting.check_error_rate({250, 60})
    end

    test "logs warning when rate exceeds threshold" do
      log =
        capture_log(fn ->
          ErrorAlerting.check_error_rate({250, 60})
        end)

      assert log =~ "High error rate"
    end

    test "logs warning when rate exactly exceeds threshold (101 errors/min)" do
      log =
        capture_log(fn ->
          # 101 errors in 60 seconds = 101/min > 100/min threshold
          ErrorAlerting.check_error_rate({101, 60})
        end)

      assert log =~ "High error rate"
    end

    test "is silent at exactly the threshold (100 errors/min)" do
      log =
        capture_log(fn ->
          # 100 errors in 60 seconds = exactly 100/min, not > threshold
          ErrorAlerting.check_error_rate({100, 60})
        end)

      refute log =~ "High error rate"
    end

    test "accepts a custom threshold option" do
      log =
        capture_log(fn ->
          # 50 errors/min > custom threshold of 10
          ErrorAlerting.check_error_rate({50, 60}, threshold: 10)
        end)

      assert log =~ "High error rate"
    end

    test "is silent when rate is below custom threshold" do
      log =
        capture_log(fn ->
          # 5 errors/min < custom threshold of 10
          ErrorAlerting.check_error_rate({5, 60}, threshold: 10)
        end)

      refute log =~ "High error rate"
    end

    test "handles a short window (rate normalised to per-minute)" do
      log =
        capture_log(fn ->
          # 200 errors in 10 seconds = 1200/min >> 100/min threshold
          ErrorAlerting.check_error_rate({200, 10})
        end)

      assert log =~ "High error rate"
    end
  end
end
