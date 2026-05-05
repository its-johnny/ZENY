defmodule Zeny.SanitizationTest do
  use ExUnit.Case, async: true
  use ExUnitProperties

  alias Zeny.Sanitization

  # ---------------------------------------------------------------------------
  # Unit tests
  # ---------------------------------------------------------------------------

  describe "sanitize_string/1" do
    test "removes null bytes" do
      assert Sanitization.sanitize_string("hello\x00world") == "helloworld"
    end

    test "removes control characters except tab, newline, carriage return" do
      # \x01 (SOH) should be removed
      assert Sanitization.sanitize_string("hello\x01world") == "helloworld"
      # \x1F (US) should be removed
      assert Sanitization.sanitize_string("hello\x1Fworld") == "helloworld"
    end

    test "preserves tab, newline, and carriage return" do
      assert Sanitization.sanitize_string("hello\tworld") == "hello\tworld"
      assert Sanitization.sanitize_string("hello\nworld") == "hello\nworld"
      assert Sanitization.sanitize_string("hello\rworld") == "hello\rworld"
    end

    test "trims leading and trailing whitespace" do
      assert Sanitization.sanitize_string("  hello  ") == "hello"
    end

    test "returns empty string for empty input" do
      assert Sanitization.sanitize_string("") == ""
    end

    test "returns unchanged clean string" do
      assert Sanitization.sanitize_string("hello world") == "hello world"
    end
  end

  describe "sanitize_string/2 with max_length" do
    test "truncates to max_length" do
      assert Sanitization.sanitize_string("hello world", max_length: 5) == "hello"
    end

    test "does not truncate when string is shorter than max_length" do
      assert Sanitization.sanitize_string("hi", max_length: 10) == "hi"
    end

    test "returns empty string when max_length is 0" do
      assert Sanitization.sanitize_string("hello", max_length: 0) == ""
    end
  end

  describe "sanitize_html/1" do
    test "allows whitelisted tags" do
      assert Sanitization.sanitize_html("<b>bold</b>") == "<b>bold</b>"
      assert Sanitization.sanitize_html("<i>italic</i>") == "<i>italic</i>"
      assert Sanitization.sanitize_html("<em>em</em>") == "<em>em</em>"
      assert Sanitization.sanitize_html("<strong>strong</strong>") == "<strong>strong</strong>"
      assert Sanitization.sanitize_html("<p>paragraph</p>") == "<p>paragraph</p>"
      assert Sanitization.sanitize_html("<br>") == "<br>"
      assert Sanitization.sanitize_html("<ul><li>item</li></ul>") == "<ul><li>item</li></ul>"
    end

    test "strips disallowed tags" do
      assert Sanitization.sanitize_html("<script>alert(1)</script>") == "alert(1)"
      assert Sanitization.sanitize_html("<div>content</div>") == "content"
      assert Sanitization.sanitize_html("<span>text</span>") == "text"
    end

    test "strips attributes from non-anchor allowed tags" do
      assert Sanitization.sanitize_html("<b class=" <> "\"red\"" <> ">bold</b>") == "<b>bold</b>"
      assert Sanitization.sanitize_html("<p style=" <> "\"color:red\"" <> ">text</p>") == "<p>text</p>"
    end

    test "keeps safe href on anchor tags" do
      input = "<a href=" <> "\"https://example.com\"" <> ">link</a>"
      result = Sanitization.sanitize_html(input)
      expected = "<a href=" <> "\"https://example.com\"" <> ">link</a>"
      assert result == expected
    end

    test "keeps http href on anchor tags" do
      input = "<a href=" <> "\"http://example.com\"" <> ">link</a>"
      result = Sanitization.sanitize_html(input)
      expected = "<a href=" <> "\"http://example.com\"" <> ">link</a>"
      assert result == expected
    end

    test "strips javascript href from anchor tags" do
      input = "<a href=" <> "\"javascript:alert(1)\"" <> ">bad</a>"
      result = Sanitization.sanitize_html(input)
      assert result == "<a>bad</a>"
    end

    test "strips extra attributes from anchor tags, keeps only href" do
      input = "<a href=" <> "\"https://example.com\"" <> " onclick=" <> "\"evil()\"" <> " class=" <> "\"x\"" <> ">link</a>"
      result = Sanitization.sanitize_html(input)
      expected = "<a href=" <> "\"https://example.com\"" <> ">link</a>"
      assert result == expected
    end

    test "strips anchor tag with no href" do
      input = "<a onclick=" <> "\"evil()\"" <> ">bad</a>"
      result = Sanitization.sanitize_html(input)
      assert result == "<a>bad</a>"
    end

    test "handles mixed content" do
      input = "<b>bold</b><script>evil()</script><i>italic</i>"
      assert Sanitization.sanitize_html(input) == "<b>bold</b>evil()<i>italic</i>"
    end

    test "returns plain text unchanged" do
      assert Sanitization.sanitize_html("plain text") == "plain text"
    end
  end

  describe "remove_null_bytes/1" do
    test "removes null bytes" do
      assert Sanitization.remove_null_bytes("hello\x00world") == "helloworld"
    end

    test "removes multiple null bytes" do
      assert Sanitization.remove_null_bytes("\x00a\x00b\x00") == "ab"
    end

    test "returns unchanged string with no null bytes" do
      assert Sanitization.remove_null_bytes("hello") == "hello"
    end

    test "returns empty string for empty input" do
      assert Sanitization.remove_null_bytes("") == ""
    end
  end

  # ---------------------------------------------------------------------------
  # Property 34: Sanitization removes malicious input
  # Validates: Requirements 22.4, 61.4
  # ---------------------------------------------------------------------------

  @tag :property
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
