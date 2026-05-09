defmodule ZenyWeb.DocsControllerTest do
  @moduledoc """
  Tests for development API documentation routes.
  """

  use ZenyWeb.ConnCase, async: true

  describe "GET /docs" do
    test "renders the API documentation index", %{conn: conn} do
      conn =
        conn
        |> put_req_header("accept", "text/html")
        |> get(~p"/docs")

      assert html_response(conn, 200) =~ "ZENY API Docs"
      assert conn.resp_body =~ "/docs/openapi.json"
      assert conn.resp_body =~ "/docs/graphql.json"
      assert conn.resp_body =~ "AUTHENTICATION_FAILED"
    end
  end

  describe "GET /docs/openapi.json" do
    test "returns OpenAPI documentation for webhook endpoints", %{conn: conn} do
      conn =
        conn
        |> put_req_header("accept", "application/json")
        |> get(~p"/docs/openapi.json")

      body = json_response(conn, 200)

      assert body["openapi"] == "3.1.0"
      assert body["paths"]["/api/v1/webhooks/stripe"]["post"]["parameters"]
      assert body["x-error-codes"] |> Enum.any?(&(&1["code"] == "RATE_LIMITED"))
      assert body["x-rate-limits"] |> Enum.any?(&(&1["area"] == "GraphQL authenticated"))
    end
  end

  describe "GET /docs/graphql.json" do
    test "returns Absinthe introspection data", %{conn: conn} do
      conn =
        conn
        |> put_req_header("accept", "application/json")
        |> get(~p"/docs/graphql.json")

      body = json_response(conn, 200)
      type_names = body["data"]["__schema"]["types"] |> Enum.map(& &1["name"])

      assert "RootQueryType" in type_names
      assert "RootMutationType" in type_names
    end
  end

  describe "GET /docs/graphql.sdl" do
    test "returns GraphQL SDL text", %{conn: conn} do
      conn =
        conn
        |> put_req_header("accept", "text/plain")
        |> get(~p"/docs/graphql.sdl")

      assert text_response(conn, 200) =~ "type RootQueryType"
      assert conn.resp_body =~ "type RootMutationType"
    end
  end
end
