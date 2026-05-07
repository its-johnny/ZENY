defmodule Zeny.TracingTest do
  @moduledoc """
  Unit tests for Zeny.Tracing.

  Verifies that the tracing helpers work correctly in test env where there
  may be no active OpenTelemetry span. All functions must not crash.

  Requirements: 53.5, 74.7
  """

  use ExUnit.Case, async: true

  alias Zeny.Tracing

  # ---------------------------------------------------------------------------
  # with_span/3
  # ---------------------------------------------------------------------------

  describe "with_span/3" do
    test "executes the function and returns its result" do
      result = Tracing.with_span("test.span", %{}, fn -> :my_result end)
      assert result == :my_result
    end

    test "returns the function result when function returns a value" do
      result = Tracing.with_span("test.span", %{"key" => "value"}, fn -> 42 end)
      assert result == 42
    end

    test "works with empty attrs (default)" do
      result = Tracing.with_span("test.span.empty", fn -> "done" end)
      assert result == "done"
    end

    test "works with empty attrs map" do
      result = Tracing.with_span("test.span.empty_map", %{}, fn -> {:ok, "value"} end)
      assert result == {:ok, "value"}
    end

    test "works with string-keyed attrs" do
      result =
        Tracing.with_span("test.span.attrs", %{"user.id" => "u-1", "operation" => "create"}, fn ->
          "completed"
        end)

      assert result == "completed"
    end

    test "propagates exceptions from the function" do
      assert_raise RuntimeError, "boom", fn ->
        Tracing.with_span("test.span.raise", %{}, fn ->
          raise RuntimeError, "boom"
        end)
      end
    end

    test "does not crash when there is no active span" do
      # In test env there may be no active span — should still work
      assert :ok =
               Tracing.with_span("test.no_span", %{}, fn ->
                 :ok
               end)
    end
  end

  # ---------------------------------------------------------------------------
  # set_attributes/1
  # ---------------------------------------------------------------------------

  describe "set_attributes/1" do
    test "does not crash with an empty map" do
      assert Tracing.set_attributes(%{}) != :error
    end

    test "does not crash with string-keyed attributes" do
      # Should not raise even when there is no active span
      Tracing.set_attributes(%{"user.id" => "u-1", "company.id" => "c-1"})
    end

    test "does not crash with mixed attributes" do
      Tracing.set_attributes(%{
        "http.method" => "POST",
        "http.status_code" => 200
      })
    end
  end

  # ---------------------------------------------------------------------------
  # record_exception/2
  # ---------------------------------------------------------------------------

  describe "record_exception/2" do
    test "does not crash with a RuntimeError" do
      exception = %RuntimeError{message: "test exception"}
      # Should not raise even when there is no active span
      Tracing.record_exception(exception, [])
    end

    test "does not crash with an empty stacktrace" do
      exception = %ArgumentError{message: "bad arg"}
      Tracing.record_exception(exception, [])
    end

    test "does not crash with a default stacktrace argument" do
      exception = %RuntimeError{message: "default stacktrace test"}
      Tracing.record_exception(exception)
    end

    test "does not crash when called outside a span" do
      exception = %RuntimeError{message: "no span"}
      # In test env there may be no active span — should still not crash
      Tracing.record_exception(exception, [])
    end
  end
end
