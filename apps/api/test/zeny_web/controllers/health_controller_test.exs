defmodule ZenyWeb.HealthControllerTest do
  use ZenyWeb.ConnCase

  describe "GET /health" do
    test "returns healthy status when all services are up", %{conn: conn} do
      conn = get(conn, ~p"/health")
      
      assert json_response(conn, 200)
      response = json_response(conn, 200)
      
      assert response["status"] == "healthy"
      assert response["services"]["api"]["status"] == "healthy"
      assert response["services"]["database"]["status"] == "healthy"
      assert response["services"]["redis"]["status"] == "healthy"
    end
  end
end
