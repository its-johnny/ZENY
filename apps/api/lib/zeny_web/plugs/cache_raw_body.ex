defmodule ZenyWeb.Plugs.CacheRawBody do
  @moduledoc """
  Custom body reader for `Plug.Parsers` that caches the raw request body.

  Phoenix's `Plug.Parsers` consumes the request body during parameter parsing,
  making it unavailable for webhook signature verification.  This module
  provides a custom `body_reader` callback for `Plug.Parsers` that reads the
  body and stores it in `conn.assigns[:raw_body]` before parsing proceeds.

  ## Usage in endpoint.ex

  Replace the default `Plug.Parsers` configuration with:

      plug Plug.Parsers,
        parsers: [:urlencoded, :multipart, :json],
        pass: ["*/*"],
        json_decoder: Phoenix.json_library(),
        body_reader: {ZenyWeb.Plugs.CacheRawBody, :read_body, []}

  Controllers can then access the raw body via `conn.assigns[:raw_body]`.

  Requirements: 19.2
  """

  @doc """
  Custom body reader callback for `Plug.Parsers`.

  Reads the request body, stores it in `conn.assigns[:raw_body]`, and returns
  the body for further parsing.
  """
  def read_body(conn, opts) do
    case Plug.Conn.read_body(conn, opts) do
      {:ok, body, conn} ->
        conn = update_raw_body(conn, body)
        {:ok, body, conn}

      {:more, partial, conn} ->
        conn = update_raw_body(conn, partial)
        {:more, partial, conn}

      {:error, reason} ->
        {:error, reason}
    end
  end

  # Accumulate body chunks in case of chunked reads.
  defp update_raw_body(conn, chunk) do
    existing = conn.assigns[:raw_body] || ""
    Plug.Conn.assign(conn, :raw_body, existing <> chunk)
  end
end
