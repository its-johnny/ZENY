defmodule ZenyWeb.Plugs.CORS do
  @moduledoc """
  CORS configuration for the API.
  Allows requests from configured origins.
  """

  def allowed_origins do
    origins = System.get_env("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:3001,http://localhost:19006")

    origins
    |> String.split(",")
    |> Enum.map(&String.trim/1)
  end
end
