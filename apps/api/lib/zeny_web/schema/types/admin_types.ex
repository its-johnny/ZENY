defmodule ZenyWeb.Schema.Types.AdminTypes do
  @moduledoc """
  GraphQL type definitions for admin/backoffice platform statistics.
  """

  use Absinthe.Schema.Notation

  object :platform_stats do
    field :total_users, non_null(:integer)
    field :total_events, non_null(:integer)
    field :events_published, non_null(:integer)
    field :events_draft, non_null(:integer)
    field :events_archived, non_null(:integer)
    field :total_companies, non_null(:integer)
    field :total_tickets, non_null(:integer)
    field :tickets_active, non_null(:integer)
    field :tickets_used, non_null(:integer)
    field :tickets_cancelled, non_null(:integer)
    field :total_orders, non_null(:integer)
    field :orders_paid, non_null(:integer)
    field :orders_pending, non_null(:integer)
    field :orders_expired, non_null(:integer)
    field :total_revenue, non_null(:integer)
  end

  object :platform_stats_trend do
    field :users_change, non_null(:float)
    field :companies_change, non_null(:float)
    field :events_change, non_null(:float)
    field :tickets_change, non_null(:float)
  end
end
