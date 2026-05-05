defmodule Zeny.Sanitization do
  @moduledoc """
  String and HTML sanitization utilities.

  Provides functions to remove dangerous characters from user-supplied strings
  and to strip unsafe HTML tags/attributes before storage or rendering.

  Requirements: 22.4, 61.4, 69.5
  """

  # Allowed HTML tags (lowercase).
  @allowed_tags ~w(b i em strong p br ul ol li a)

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc """
  Sanitizes a string by:
  1. Removing null bytes (`\\0`).
  2. Removing Unicode control characters (codepoints 1–31 and 127)
     except horizontal tab (9), newline (10), and carriage return (13).
  3. Trimming leading/trailing whitespace.

  Returns the sanitized string.

  ## Examples

      iex> Zeny.Sanitization.sanitize_string("hello\\x00world")
      "helloworld"

      iex> Zeny.Sanitization.sanitize_string("  hello\\x01world  ")
      "helloworld"
  """
  @spec sanitize_string(String.t()) :: String.t()
  def sanitize_string(input) when is_binary(input) do
    input
    |> remove_null_bytes()
    |> remove_control_characters()
    |> String.trim()
  end

  def sanitize_string(input), do: sanitize_string(to_string(input))

  @doc """
  Sanitizes a string with an optional `max_length:` option.

  After sanitization the result is truncated to `max_length` graphemes if the
  option is provided.

  ## Options

  - `:max_length` — maximum number of graphemes to keep (default: no limit)

  ## Examples

      iex> Zeny.Sanitization.sanitize_string("hello world", max_length: 5)
      "hello"
  """
  @spec sanitize_string(String.t(), keyword()) :: String.t()
  def sanitize_string(input, opts) when is_binary(input) and is_list(opts) do
    sanitized = sanitize_string(input)

    case Keyword.get(opts, :max_length) do
      nil -> sanitized
      max when is_integer(max) and max >= 0 -> String.slice(sanitized, 0, max)
      _ -> sanitized
    end
  end

  def sanitize_string(input, opts), do: sanitize_string(to_string(input), opts)

  @doc """
  Sanitizes HTML by stripping all tags except a safe whitelist.

  Allowed tags: `b`, `i`, `em`, `strong`, `p`, `br`, `ul`, `ol`, `li`, `a`.

  For `<a>` tags, only the `href` attribute is kept, and only when it starts
  with `http://` or `https://`. All other attributes on all tags are stripped.

  Returns the sanitized HTML string.

  ## Examples

      iex> Zeny.Sanitization.sanitize_html("<b>bold</b><script>alert(1)</script>")
      "<b>bold</b>"

      iex> Zeny.Sanitization.sanitize_html(~s(<a href="https://example.com" onclick="evil()">link</a>))
      ~s(<a href="https://example.com">link</a>)

      iex> Zeny.Sanitization.sanitize_html(~s(<a href="javascript:alert(1)">bad</a>))
      "<a>bad</a>"
  """
  @spec sanitize_html(String.t()) :: String.t()
  def sanitize_html(input) when is_binary(input) do
    # Replace all HTML tags with either a sanitized version or nothing.
    Regex.replace(~r/<\/?[a-zA-Z][^>]*>/s, input, fn tag ->
      sanitize_tag(tag)
    end)
  end

  def sanitize_html(input), do: sanitize_html(to_string(input))

  @doc """
  Removes null bytes (`\\0`) from a string.

  Returns the cleaned string.

  ## Examples

      iex> Zeny.Sanitization.remove_null_bytes("hello\\x00world")
      "helloworld"
  """
  @spec remove_null_bytes(String.t()) :: String.t()
  def remove_null_bytes(input) when is_binary(input) do
    String.replace(input, "\0", "")
  end

  def remove_null_bytes(input), do: remove_null_bytes(to_string(input))

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  # Remove control characters (codepoints 0–31 and 127) except tab (9),
  # newline (10), and carriage return (13).
  defp remove_control_characters(input) do
    input
    |> String.graphemes()
    |> Enum.reject(&control_character?/1)
    |> IO.iodata_to_binary()
  end

  defp control_character?(<<cp::utf8>>) when cp in [9, 10, 13], do: false
  defp control_character?(<<cp::utf8>>) when cp >= 0 and cp <= 31, do: true
  defp control_character?(<<127::utf8>>), do: true
  defp control_character?(_), do: false

  # Sanitize a single HTML tag match.
  # Returns the sanitized tag string, or "" if the tag is not allowed.
  defp sanitize_tag(tag) do
    # Closing tag: </tagname>
    case Regex.run(~r/^<\/([a-zA-Z]+)\s*>$/, tag) do
      [_, tag_name] ->
        lower = String.downcase(tag_name)
        if lower in @allowed_tags, do: "</#{lower}>", else: ""

      nil ->
        # Opening (possibly self-closing) tag: <tagname ...>
        case Regex.run(~r/^<([a-zA-Z]+)((?:\s[^>]*)?)(\s*\/?)>$/s, tag) do
          [_, tag_name, attrs_str, self_close] ->
            lower = String.downcase(tag_name)

            if lower in @allowed_tags do
              sanitized_attrs = sanitize_attributes(lower, attrs_str)
              "<#{lower}#{sanitized_attrs}#{self_close}>"
            else
              ""
            end

          nil ->
            ""
        end
    end
  end

  # For <a> tags, extract and validate the href attribute.
  # For all other allowed tags, strip all attributes.
  defp sanitize_attributes("a", attrs_str) do
    case Regex.run(~r/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]*))/i, attrs_str) do
      [_, href, "", ""] -> safe_href(href)
      [_, "", href, ""] -> safe_href(href)
      [_, "", "", href] -> safe_href(href)
      [_, href | _] -> safe_href(href)
      nil -> ""
    end
  end

  defp sanitize_attributes(_tag, _attrs_str), do: ""

  defp safe_href(href) do
    if String.starts_with?(href, "http://") or String.starts_with?(href, "https://") do
      ~s( href="#{href}")
    else
      ""
    end
  end
end
