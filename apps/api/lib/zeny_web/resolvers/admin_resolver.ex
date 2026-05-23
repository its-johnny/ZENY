defmodule ZenyWeb.Resolvers.AdminResolver do
  @moduledoc "GraphQL resolvers for backoffice admin operations."

  alias Zeny.Accounts
  alias Zeny.Repo

  import Ecto.Query

  @doc "Updates a user's global role. Requires SUPERADMIN (enforced by middleware)."
  @spec update_global_role(any(), map(), map()) :: {:ok, map()} | {:error, String.t()}
  def update_global_role(_parent, %{user_id: user_id, role: role}, %{
        context: %{current_user: actor}
      }) do
    case Accounts.get_user(user_id) do
      nil -> {:error, "not_found"}
      user -> Accounts.update_global_role(user, role, actor.id)
    end
  end

  def update_global_role(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Returns platform-wide statistics. Requires SUPPORT or SUPERADMIN (enforced by middleware)."
  def platform_stats(_parent, _args, _resolution) do
    stats = %{
      total_users: count_users(),
      total_events: count_events(),
      events_published: count_events_by_visibility("published"),
      events_draft: count_events_by_visibility("draft"),
      events_archived: count_events_by_visibility("archived"),
      total_companies: count_companies(),
      total_tickets: count_tickets(),
      tickets_active: count_tickets_by_status("active"),
      tickets_used: count_tickets_by_status("used"),
      tickets_cancelled: count_tickets_by_status("cancelled"),
      total_orders: count_orders(),
      orders_paid: count_orders_by_status("paid"),
      orders_pending: count_orders_by_status("pending"),
      orders_expired: count_orders_by_status("expired"),
      total_revenue: sum_revenue()
    }

    {:ok, stats}
  end

  @doc "Returns platform statistics 30-day trends. Requires SUPPORT or SUPERADMIN (enforced by middleware)."
  def platform_stats_trend(_parent, _args, _resolution) do
    trends = %{
      users_change: calculate_trend("users"),
      companies_change: calculate_trend("companies"),
      events_change: calculate_trend("events"),
      tickets_change: calculate_trend("tickets")
    }

    {:ok, trends}
  end

  defp calculate_trend(table_name) do
    thirty_days_ago = DateTime.utc_now() |> DateTime.add(-30 * 24 * 3600, :second) |> DateTime.truncate(:second)
    total = Repo.aggregate(from(x in table_name), :count, :id)
    recent = Repo.aggregate(from(x in table_name, where: x.inserted_at >= ^thirty_days_ago), :count, :id)
    previous = max(total - recent, 0)

    if previous == 0 do
      if recent == 0, do: 0.0, else: 100.0
    else
      (recent / previous) * 100.0 |> Float.round(2)
    end
  end

  @doc "Returns a paginated list of all orders. Requires SUPPORT or SUPERADMIN (enforced by middleware)."
  def list_orders(_parent, args, _ctx) do
    opts = %{
      first: Map.get(args, :first, 20),
      after: Map.get(args, :after)
    }

    {orders, has_next} = Zeny.Tickets.list_all_orders(opts)

    # Preload :user for each order so we can query order.user.email
    orders = Repo.preload(orders, :user)

    edges =
      Enum.map(orders, fn o ->
        %{node: o, cursor: Base.encode64(o.id)}
      end)

    {:ok,
     %{
       edges: edges,
       page_info: %{
         has_next_page: has_next,
         end_cursor:
           List.last(edges)
           |> case do
             nil -> nil
             edge -> edge.cursor
           end
       }
     }}
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp count_users do
    Repo.aggregate(from(u in "users"), :count, :id)
  end

  defp count_events do
    Repo.aggregate(from(e in "events"), :count, :id)
  end

  defp count_events_by_visibility(visibility) do
    Repo.aggregate(from(e in "events", where: e.visibility == ^visibility), :count, :id)
  end

  defp count_companies do
    Repo.aggregate(from(c in "companies"), :count, :id)
  end

  defp count_tickets do
    Repo.aggregate(from(t in "tickets"), :count, :id)
  end

  defp count_tickets_by_status(status) do
    Repo.aggregate(from(t in "tickets", where: t.status == ^status), :count, :id)
  end

  defp count_orders do
    Repo.aggregate(from(o in "orders"), :count, :id)
  end

  defp count_orders_by_status(status) do
    Repo.aggregate(from(o in "orders", where: o.status == ^status), :count, :id)
  end

  defp sum_revenue do
    Repo.one(
      from(o in "orders",
        where: o.status == "paid",
        select: coalesce(sum(o.total_amount), 0)
      )
    )
  end
end
