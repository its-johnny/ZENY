defmodule ZenyWeb.DocsController do
  use ZenyWeb, :controller

  @moduledoc """
  Development API documentation endpoints.
  """

  alias ZenyWeb.ApiDocs

  @doc """
  Render the development API documentation index.
  """
  @spec index(Plug.Conn.t(), map()) :: Plug.Conn.t()
  def index(conn, _params) do
    conn
    |> put_resp_content_type("text/html")
    |> send_resp(200, ApiDocs.html())
  end

  @doc """
  Return OpenAPI JSON for REST endpoints.
  """
  @spec openapi(Plug.Conn.t(), map()) :: Plug.Conn.t()
  def openapi(conn, _params) do
    json(conn, ApiDocs.openapi())
  end

  @doc """
  Return GraphQL introspection JSON.
  """
  @spec graphql(Plug.Conn.t(), map()) :: Plug.Conn.t()
  def graphql(conn, _params) do
    case ApiDocs.graphql_introspection() do
      {:ok, payload} ->
        json(conn, payload)

      {:error, reason} ->
        conn
        |> put_status(:internal_server_error)
        |> json(%{
          error: "GraphQL schema introspection failed",
          code: "INTERNAL_ERROR",
          reason: inspect(reason)
        })
    end
  end

  @doc """
  Return GraphQL SDL.
  """
  @spec graphql_sdl(Plug.Conn.t(), map()) :: Plug.Conn.t()
  def graphql_sdl(conn, _params) do
    text(conn, ApiDocs.graphql_sdl())
  end
end
