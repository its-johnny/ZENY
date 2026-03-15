defmodule ZenyWeb.Resolvers.AuditResolver do
  @moduledoc """
  GraphQL resolver for audit log queries.

  Access is restricted to SUPERADMIN and SUPPORT roles via middleware.

  Requirements: 27.6
  """

  alias Zeny.Audit

  @doc "Returns a paginated list of audit log entries with optional filters."
  def list_audit_logs(_parent, args, _resolution) do
    filters = build_filters(args)
    entries = Audit.query_logs(filters)
    total = Audit.count_logs(filters)
    {:ok, %{entries: entries, total: total}}
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp build_filters(args) do
    %{}
    |> maybe_put(:user_id, Map.get(args, :user_id))
    |> maybe_put(:resource_type, Map.get(args, :resource_type))
    |> maybe_put(:action, Map.get(args, :action))
    |> maybe_put(:from, Map.get(args, :from))
    |> maybe_put(:to, Map.get(args, :to))
    |> maybe_put(:limit, Map.get(args, :limit))
    |> maybe_put(:offset, Map.get(args, :offset))
  end

  defp maybe_put(map, _key, nil), do: map
  defp maybe_put(map, key, value), do: Map.put(map, key, value)
end
