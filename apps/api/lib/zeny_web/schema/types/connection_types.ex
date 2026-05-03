defmodule ZenyWeb.Schema.Types.ConnectionTypes do
  @moduledoc """
  Shared Absinthe Relay connection types for cursor-based pagination.

  Requirements: 35.2 (cursor-only pagination — no totalCount/total)
  """

  use Absinthe.Schema.Notation

  # NOTE: object :page_info is provided by absinthe_relay automatically.
  # Do NOT define it here — it causes a duplicate type error.
end
