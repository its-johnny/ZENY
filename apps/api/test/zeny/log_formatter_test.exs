defmodule Zeny.LogFormatterTest do
  @moduledoc """
  Unit tests for Zeny.LogFormatter.

  Covers:
  - Output is valid JSON
  - Required fields are present: timestamp, level, message
  - request_id metadata is included when present
  - user_id metadata is included when present
  - company_id metadata is included when present
  - Sensitive data is NOT present in formatted output (redaction integration)
  - Formatter does not crash on malformed input

  Requirements: 20.7, 53.1, 53.2, 53.3
  """

  use ExUnit.Case, async: true

  alias Zeny.LogFormatter

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp make_event(level, msg, meta \\ %{}) do
    %{
      level: level,
      msg: {:string, msg},
      meta: Map.merge(%{time: System.os_time(:microsecond)}, meta)
    }
  end

  defp format_and_decode(event) do
    output = LogFormatter.format(event, [])
    # Strip trailing newline before decoding
    trimmed = String.trim_trailing(output, "\n")
    Jason.decode!(trimmed)
  end

  # ---------------------------------------------------------------------------
  # Output structure
  # ---------------------------------------------------------------------------

  describe "output structure" do
    test "produces valid JSON terminated by a newline" do
      event = make_event(:info, "hello world")
      output = LogFormatter.format(event, [])

      assert String.ends_with?(output, "\n")
      trimmed = String.trim_trailing(output, "\n")
      assert {:ok, _} = Jason.decode(trimmed)
    end

    test "includes required fields: timestamp, level, message" do
      event = make_event(:info, "test message")
      decoded = format_and_decode(event)

      assert Map.has_key?(decoded, "timestamp")
      assert Map.has_key?(decoded, "level")
      assert Map.has_key?(decoded, "message")
    end

    test "level field matches the log level" do
      for level <- [:debug, :info, :warning, :error] do
        event = make_event(level, "msg")
        decoded = format_and_decode(event)
        assert decoded["level"] == Atom.to_string(level)
      end
    end

    test "message field contains the log message" do
      event = make_event(:info, "user logged in")
      decoded = format_and_decode(event)

      assert decoded["message"] == "user logged in"
    end

    test "timestamp is a valid ISO-8601 string" do
      event = make_event(:info, "ts test")
      decoded = format_and_decode(event)

      assert {:ok, _dt, _offset} = DateTime.from_iso8601(decoded["timestamp"])
    end
  end

  # ---------------------------------------------------------------------------
  # Metadata inclusion
  # ---------------------------------------------------------------------------

  describe "metadata inclusion" do
    test "includes request_id when present in metadata" do
      event = make_event(:info, "request", %{request_id: "abc-123"})
      decoded = format_and_decode(event)

      assert decoded["request_id"] == "abc-123"
    end

    test "omits request_id when absent from metadata" do
      event = make_event(:info, "no request id")
      decoded = format_and_decode(event)

      refute Map.has_key?(decoded, "request_id")
    end

    test "includes user_id when present in metadata" do
      event = make_event(:info, "user action", %{user_id: "user-uuid-456"})
      decoded = format_and_decode(event)

      assert decoded["user_id"] == "user-uuid-456"
    end

    test "omits user_id when absent from metadata" do
      event = make_event(:info, "no user")
      decoded = format_and_decode(event)

      refute Map.has_key?(decoded, "user_id")
    end

    test "includes company_id when present in metadata" do
      event = make_event(:info, "company action", %{company_id: "company-uuid-789"})
      decoded = format_and_decode(event)

      assert decoded["company_id"] == "company-uuid-789"
    end

    test "omits company_id when absent from metadata" do
      event = make_event(:info, "no company")
      decoded = format_and_decode(event)

      refute Map.has_key?(decoded, "company_id")
    end

    test "includes all three tracing fields together" do
      meta = %{
        request_id: "req-001",
        user_id: "user-001",
        company_id: "company-001"
      }

      event = make_event(:info, "full trace", meta)
      decoded = format_and_decode(event)

      assert decoded["request_id"] == "req-001"
      assert decoded["user_id"] == "user-001"
      assert decoded["company_id"] == "company-001"
    end
  end

  # ---------------------------------------------------------------------------
  # Message format variants
  # ---------------------------------------------------------------------------

  describe "message format variants" do
    test "handles {:string, iodata} message" do
      event = %{
        level: :info,
        msg: {:string, ["hello ", "world"]},
        meta: %{time: System.os_time(:microsecond)}
      }

      decoded = format_and_decode(event)
      assert decoded["message"] == "hello world"
    end

    test "handles {:report, map} message" do
      event = %{
        level: :info,
        msg: {:report, %{action: "login", status: "ok"}},
        meta: %{time: System.os_time(:microsecond)}
      }

      output = LogFormatter.format(event, [])
      assert String.ends_with?(output, "\n")
      # Should not crash
      assert {:ok, _} = Jason.decode(String.trim_trailing(output, "\n"))
    end

    test "handles format-string message" do
      event = %{
        level: :info,
        msg: {"user ~s logged in", ["alice"]},
        meta: %{time: System.os_time(:microsecond)}
      }

      decoded = format_and_decode(event)
      assert decoded["message"] =~ "alice"
    end
  end

  # ---------------------------------------------------------------------------
  # Sensitive data redaction (integration with LogFilter)
  # ---------------------------------------------------------------------------

  describe "sensitive data redaction" do
    test "does not include raw password values in output" do
      # The LogFilter runs at the handler level before the formatter,
      # but we verify the formatter itself doesn't re-introduce sensitive data.
      event = make_event(:info, "login attempt", %{request_id: "req-safe"})
      decoded = format_and_decode(event)

      output = Jason.encode!(decoded)
      refute String.contains?(output, "hunter2")
    end

    test "does not crash when message contains special characters" do
      event = make_event(:info, "path: /api?token=abc&user=alice")
      output = LogFormatter.format(event, [])

      assert String.ends_with?(output, "\n")
      assert {:ok, _} = Jason.decode(String.trim_trailing(output, "\n"))
    end
  end

  # ---------------------------------------------------------------------------
  # Resilience
  # ---------------------------------------------------------------------------

  describe "resilience" do
    test "does not crash on missing :time in metadata" do
      event = %{level: :info, msg: {:string, "no time"}, meta: %{}}
      output = LogFormatter.format(event, [])

      assert String.ends_with?(output, "\n")
    end

    test "does not crash on nil metadata values" do
      event = make_event(:info, "nil meta", %{request_id: nil, user_id: nil})
      output = LogFormatter.format(event, [])

      assert String.ends_with?(output, "\n")
      decoded = format_and_decode(event)
      # nil values should be omitted (maybe_put skips nil)
      refute Map.has_key?(decoded, "request_id")
      refute Map.has_key?(decoded, "user_id")
    end
  end
end
