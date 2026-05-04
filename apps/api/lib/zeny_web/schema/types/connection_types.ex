defmodule ZenyWeb.Schema.Types.ConnectionTypes do
  @moduledoc """
  Shared Absinthe Relay connection types for cursor-based pagination.

  Requirements: 35.2 (cursor-only pagination — no totalCount/total)
  """

  use Absinthe.Schema.Notation

  # NOTE: object :page_info is provided by absinthe_relay automatically.
  # Do NOT define it here — it causes a duplicate type error.

  @desc "A cursor-paginated connection of users"
  object :user_connection do
    field :edges, non_null(list_of(non_null(:user_edge)))
    field :page_info, non_null(:user_page_info)
  end

  object :user_edge do
    field :node, non_null(:user)
    field :cursor, non_null(:string)
  end

  object :user_page_info do
    field :has_next_page, non_null(:boolean)
    field :end_cursor, :string
  end

  @desc "A cursor-paginated connection of companies"
  object :company_connection do
    field :edges, non_null(list_of(non_null(:company_edge)))
    field :page_info, non_null(:company_page_info)
  end

  object :company_edge do
    field :node, non_null(:company)
    field :cursor, non_null(:string)
  end

  object :company_page_info do
    field :has_next_page, non_null(:boolean)
    field :end_cursor, :string
  end
end
