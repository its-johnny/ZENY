defmodule ZenyWeb.Plugs.BotDetection do
  @moduledoc """
  Plug that validates User-Agent headers and blocks suspicious automated clients.

  Blocks requests that:
  - Have a missing or empty User-Agent header
  - Match known bot/scraper User-Agent patterns (curl, wget, python-requests, etc.)

  Official mobile apps identify via `User-Agent` or `X-ZENY-Client` headers starting
  with `ZENY-` (Android React Native uses okhttp and cannot override User-Agent).

  Blocked requests receive a 403 Forbidden response and the connection is halted.
  All blocked requests are logged via `Logger.warning/1` for monitoring.

  Supports a `skip: true` opt to bypass detection (useful for tests).

  Requirements: 26.3
  """

  @behaviour Plug

  require Logger

  import Plug.Conn

  @impl Plug
  def init(opts), do: opts

  @impl Plug
  def call(conn, opts) do
    if Keyword.get(opts, :skip, false) do
      conn
    else
      user_agent = conn |> get_req_header("user-agent") |> List.first() || ""
      zeny_client = conn |> get_req_header("x-zeny-client") |> List.first() || ""

      cond do
        trusted_mobile_client?(user_agent, zeny_client) ->
          conn

        suspicious_user_agent?(user_agent) ->
          Logger.warning("BotDetection: blocked request with User-Agent: #{inspect(user_agent)}")

          conn
          |> send_resp(403, "Forbidden")
          |> halt()

        true ->
          conn
      end
    end
  end

  defp trusted_mobile_client?(user_agent, zeny_client) do
    String.match?(user_agent, ~r/^ZENY-/i) or String.match?(zeny_client, ~r/^ZENY-/i)
  end

  defp suspicious_user_agent?(""), do: true

  defp suspicious_user_agent?(ua) do
    bot_patterns = [
      ~r/curl/i,
      ~r/wget/i,
      ~r/python-requests/i,
      ~r/scrapy/i,
      ~r/go-http-client/i,
      ~r/java\//i,
      ~r/libwww-perl/i,
      ~r/httpie/i,
      ~r/okhttp/i
    ]

    Enum.any?(bot_patterns, &Regex.match?(&1, ua))
  end
end
