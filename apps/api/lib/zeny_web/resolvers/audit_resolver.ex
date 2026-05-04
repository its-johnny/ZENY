defmodule ZenyWeb.Resolvers.AuditResolver do
  @moduledoc """
  GraphQL resolver for audit log queries.

  Access is restricted to SUPERADMIN and SUPPORT roles via middleware.

  Requirements: 27.6
  """

  import Ecto.Query

  alias Zeny.Accounts.User
  alias Zeny.Audit
  alias Zeny.Repo

  @doc "Returns a paginated list of audit log entries with optional filters."
  def list_audit_logs(_parent, args, _resolution) do
    filters = build_filters(args)
    limit = min(Map.get(args, :limit, 25), 200)
    offset = Map.get(args, :offset, 0)

    filters_with_pagination = Map.merge(filters, %{limit: limit, offset: offset})
    entries = Audit.query_logs(filters_with_pagination)
    total = Audit.count_logs(filters)

    # Enrich entries with user info
    enriched = enrich_with_users(entries)

    has_next_page = offset + length(entries) < total

    {:ok, %{entries: enriched, total: total, has_next_page: has_next_page}}
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp enrich_with_users(entries) do
    user_ids =
      entries
      |> Enum.map(& &1.user_id)
      |> Enum.reject(&is_nil/1)
      |> Enum.uniq()

    users_by_id =
      if user_ids == [] do
        %{}
      else
        Repo.all(from u in User, where: u.id in ^user_ids, select: {u.id, u})
        |> Map.new()
      end

    Enum.map(entries, fn entry ->
      user =
        case Map.get(users_by_id, entry.user_id) do
          nil -> nil
          u -> %{id: u.id, email: u.email, username: u.username}
        end

      Map.put(entry, :user, user)
    end)
  end

  defp build_filters(args) do
    %{}
    |> maybe_put(:user_id, Map.get(args, :user_id))
    |> maybe_put(:resource_type, Map.get(args, :resource_type))
    |> maybe_put(:action, Map.get(args, :action))
    |> maybe_put(:from, Map.get(args, :from))
    |> maybe_put(:to, Map.get(args, :to))
  end

  defp maybe_put(map, _key, nil), do: map
  defp maybe_put(map, key, value), do: Map.put(map, key, value)
end
