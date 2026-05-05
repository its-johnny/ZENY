defmodule Zeny.SanitizationPropertyTest do
  use ExUnit.Case, async: true
  use ExUnitProperties

  alias Zeny.Sanitization

  # ---------------------------------------------------------------------------
  # Property 34: Sanitization removes malicious input
  # Validates: Requirements 22.4, 61.4
  # ---------------------------------------------------------------------------

  @moduletag :property

  test "Property 34: sanitize_string removes control characters and null bytes" do
    # Generator for strings that may contain control characters and null bytes
    control_char_string =
      gen all(
            chars <-
              list_of(
                one_of([
                  # Normal printable ASCII
                  integer(32..126) |> map(&<<&1>>),
                  # Control characters (0–31 except 9, 10, 13)
                  integer(0..8) |> map(&<<&1>>),
                  integer(11..12) |> map(&<<&1>>),
                  integer(14..31) |> map(&<<&1>>),
                  # Null byte explicitly
                  constant("\x00")
                ]),
                max_length: 200
              )
          ) do
        IO.iodata_to_binary(chars)
      end

    check all(input <- control_char_string) do
      result = Sanitization.sanitize_string(input)

      # Property: result never contains null bytes
      refute String.contains?(result, "\0"),
             "sanitize_string/1 should remove null bytes, got: #{inspect(result)}"

      # Property: result never contains control characters (except tab/newline/CR)
      result
      |> String.to_charlist()
      |> Enum.each(fn cp ->
        if cp in 0..31 do
          assert cp in [9, 10, 13],
                 "sanitize_string/1 should remove control char #{cp}, got in: #{inspect(result)}"
        end
      end)

      # Property: result length <= input length (sanitization only removes chars)
      assert byte_size(result) <= byte_size(input),
             "sanitize_string/1 result should not be longer than input"
    end
  end
end
