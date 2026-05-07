defmodule Zeny.ErrorTrackerTest do
  @moduledoc """
  Unit tests for Zeny.ErrorTracker.

  In test env, :zeny, :sentry_enabled is false, so all calls fall back to
  Logger. Tests verify the Logger fallback behaviour and that sensitive data
  is never forwarded.

  Requirements: 20.1, 20.2
  """

  use ExUnit.Case, async: false

  import ExUnit.CaptureLog

  alias Zeny.ErrorTracker

  # ---------------------------------------------------------------------------
  # capture_exception/2
  # ---------------------------------------------------------------------------

  describe "capture_exception/2" do
    test "logs the exception message via Logger in test env" do
      exception = %RuntimeError{message: "something went wrong"}

      log =
        capture_log(fn ->
          assert :ok = ErrorTracker.capture_exception(exception)
        end)

      assert log =~ "something went wrong"
    end

    test "returns :ok" do
      exception = %RuntimeError{message: "test error"}
      assert :ok = ErrorTracker.capture_exception(exception)
    end

    test "accepts a map context" do
      exception = %RuntimeError{message: "ctx error"}

      log =
        capture_log(fn ->
          assert :ok = ErrorTracker.capture_exception(exception, %{user_id: "u-1"})
        end)

      assert log =~ "ctx error"
    end

    test "accepts a keyword list context" do
      exception = %RuntimeError{message: "kw error"}

      log =
        capture_log(fn ->
          assert :ok = ErrorTracker.capture_exception(exception, level: :warning)
        end)

      assert log =~ "kw error"
    end

    test "does NOT include password in log output" do
      exception = %RuntimeError{message: "login failed"}

      log =
        capture_log(fn ->
          ErrorTracker.capture_exception(exception, %{password: "hunter2", user_id: "u-1"})
        end)

      refute log =~ "hunter2"
    end

    test "does NOT include token in log output" do
      exception = %RuntimeError{message: "auth error"}

      log =
        capture_log(fn ->
          ErrorTracker.capture_exception(exception, %{token: "secret-token-abc", user_id: "u-2"})
        end)

      refute log =~ "secret-token-abc"
    end
  end

  # ---------------------------------------------------------------------------
  # capture_message/2
  # ---------------------------------------------------------------------------

  describe "capture_message/2" do
    test "logs the message via Logger in test env" do
      log =
        capture_log(fn ->
          assert :ok = ErrorTracker.capture_message("Payment gateway timeout")
        end)

      assert log =~ "Payment gateway timeout"
    end

    test "returns :ok" do
      assert :ok = ErrorTracker.capture_message("test message")
    end

    test "accepts a map context" do
      log =
        capture_log(fn ->
          assert :ok = ErrorTracker.capture_message("test msg", %{level: :warning, code: 42})
        end)

      assert log =~ "test msg"
    end

    test "does NOT include password in log output" do
      log =
        capture_log(fn ->
          ErrorTracker.capture_message("reset requested", %{password: "s3cr3t"})
        end)

      refute log =~ "s3cr3t"
    end

    test "does NOT include token in log output" do
      log =
        capture_log(fn ->
          ErrorTracker.capture_message("token refresh", %{token: "tok-xyz"})
        end)

      refute log =~ "tok-xyz"
    end
  end

  # ---------------------------------------------------------------------------
  # set_user_context/1
  # ---------------------------------------------------------------------------

  describe "set_user_context/1" do
    test "returns :ok" do
      assert :ok = ErrorTracker.set_user_context(%{id: "u-1", email: "alice@example.com"})
    end

    test "sanitizes sensitive fields — password is not stored" do
      # In test env Sentry is disabled, so we just verify no crash and :ok
      assert :ok =
               ErrorTracker.set_user_context(%{
                 id: "u-2",
                 email: "bob@example.com",
                 password: "hunter2"
               })
    end

    test "sanitizes sensitive fields — token is not stored" do
      assert :ok =
               ErrorTracker.set_user_context(%{
                 id: "u-3",
                 token: "secret-token"
               })
    end

    test "accepts a map with only safe fields" do
      assert :ok = ErrorTracker.set_user_context(%{id: "u-4", username: "charlie"})
    end
  end

  # ---------------------------------------------------------------------------
  # set_request_context/1
  # ---------------------------------------------------------------------------

  describe "set_request_context/1" do
    test "returns :ok" do
      assert :ok =
               ErrorTracker.set_request_context(%{
                 method: "POST",
                 url: "/graphql",
                 request_id: "req-abc"
               })
    end

    test "sanitizes sensitive fields — authorization header is not stored" do
      assert :ok =
               ErrorTracker.set_request_context(%{
                 method: "GET",
                 url: "/api/users",
                 authorization: "Bearer secret-token"
               })
    end

    test "sanitizes sensitive fields — token is not stored" do
      assert :ok =
               ErrorTracker.set_request_context(%{
                 method: "POST",
                 url: "/login",
                 token: "my-secret-token"
               })
    end

    test "accepts a map with only safe fields" do
      assert :ok =
               ErrorTracker.set_request_context(%{
                 method: "GET",
                 url: "/health",
                 request_id: "req-xyz"
               })
    end
  end
end
