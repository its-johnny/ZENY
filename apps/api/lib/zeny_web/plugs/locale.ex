defmodule ZenyWeb.Plugs.Locale do
  @moduledoc """
  Plug that resolves the request locale using the following priority:

  1. Authenticated user's stored `language` preference
  2. `Accept-Language` request header
  3. Default locale ("es")

  The resolved locale is stored in `conn.assigns[:locale]` and set as the
  process locale via `Gettext.put_locale/2` so downstream code (including
  non-GraphQL responses) can use it immediately.

  Only ISO 639-1 codes supported by the application ("es", "en") are accepted.

  Requirements: 29.2, 29.6, 29.7
  """

  @behaviour Plug

  import Plug.Conn

  @supported_locales ~w(es en)
  @default_locale "es"

  @impl Plug
  def init(opts), do: opts

  @impl Plug
  def call(conn, _opts) do
    locale =
      locale_from_user(conn) ||
        locale_from_accept_language(conn) ||
        @default_locale

    Gettext.put_locale(ZenyWeb.Gettext, locale)

    conn
    |> assign(:locale, locale)
    |> put_locale_in_absinthe_context(locale)
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  # Merges the locale into the existing Absinthe context so the Locale
  # middleware can read it during resolution.
  defp put_locale_in_absinthe_context(conn, locale) do
    existing_context =
      case conn.private do
        %{absinthe: %{context: ctx}} -> ctx
        _ -> %{}
      end

    Absinthe.Plug.put_options(conn, context: Map.put(existing_context, :locale, locale))
  end

  # Reads the authenticated user's language preference from the Absinthe context.
  # The GraphQLContext plug runs before this plug in the pipeline and sets
  # `current_user` in the Absinthe options. We read it from conn.private.
  defp locale_from_user(conn) do
    with %{current_user: %{language: lang}} when is_binary(lang) <-
           get_absinthe_context(conn) do
      normalize(lang)
    else
      _ -> nil
    end
  end

  defp get_absinthe_context(conn) do
    case conn.private do
      %{absinthe: %{context: context}} -> context
      _ -> %{}
    end
  end

  # Parses the Accept-Language header and returns the first supported locale.
  # Handles formats like: "es", "en-US,en;q=0.9,es;q=0.8", "en-GB"
  defp locale_from_accept_language(conn) do
    conn
    |> get_req_header("accept-language")
    |> parse_accept_language()
  end

  defp parse_accept_language([]), do: nil

  defp parse_accept_language([header | _]) do
    header
    |> String.split(",")
    |> Enum.map(&parse_language_tag/1)
    |> Enum.sort_by(fn {_lang, q} -> q end, :desc)
    |> Enum.find_value(fn {lang, _q} -> normalize(lang) end)
  end

  defp parse_language_tag(tag) do
    case String.split(String.trim(tag), ";") do
      [lang] ->
        {extract_primary_language(lang), 1.0}

      [lang | params] ->
        quality = extract_quality(params)
        {extract_primary_language(lang), quality}
    end
  end

  defp extract_primary_language(lang) do
    lang
    |> String.trim()
    |> String.split("-")
    |> List.first()
    |> String.downcase()
  end

  defp extract_quality(params) do
    Enum.find_value(params, 1.0, fn param ->
      case String.trim(param) do
        "q=" <> value ->
          case Float.parse(value) do
            {q, _} -> q
            :error -> 1.0
          end

        _ ->
          nil
      end
    end)
  end

  # Normalizes a language code to lowercase and checks if it's supported.
  # Returns the locale string if supported, nil otherwise.
  defp normalize(lang) when is_binary(lang) do
    normalized = String.downcase(lang)

    if normalized in @supported_locales do
      normalized
    else
      nil
    end
  end

  defp normalize(_), do: nil
end
