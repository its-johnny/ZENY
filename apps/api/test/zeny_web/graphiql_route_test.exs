defmodule ZenyWeb.GraphiQLRouteTest do
  @moduledoc """
  Tests for the development GraphiQL route.
  """

  use ZenyWeb.ConnCase, async: true

  describe "GET /graphiql" do
    test "renders the stable GraphiQL interface instead of GraphQL Playground", %{conn: conn} do
      conn =
        conn
        |> put_req_header("accept", "text/html")
        |> get(~p"/graphiql")

      assert html_response(conn, 200) =~ "<title>GraphiQL</title>"
      assert conn.resp_body =~ "graphiql/graphiql.css"
      refute conn.resp_body =~ "GraphQL Playground"
      refute conn.resp_body =~ "playground.css"
    end
  end
end
