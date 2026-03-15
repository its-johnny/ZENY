defmodule Zeny.Audit do
  @moduledoc """
  Context module for audit logging.

  Provides an immutable append-only log of sensitive system actions for
  compliance and security monitoring.

  Requirements: 27.1, 27.2, 27.3, 27.4, 27.5, 27.6
  """

  import Ecto.Query

  alias Zeny.Audit.Log
  alias Zeny.Repo

  # ---------------------------------------------------------------------------
  # Writing
  # ---------------------------------------------------------------------------

  @doc """
  Creates an audit log entry.

  ## Parameters
    - `user_id` — UUID of the acting user (nil for system actions)
    - `action` — string describing the action (e.g. "user_registered")
    - `resource_type` — type of the affected resource (e.g. "user", "company")
    - `resource_id` — UUID of the affected resource (optional)
    - `metadata` — map of additional context (passwords/tokens must be excluded)

  Returns `{:ok, log}` or `{:error, changeset}`.

  Requirements: 27.1, 27.2
  """
  @spec log(binary() | nil, String.t(), String.t(), binary() | nil, map()) ::
          {:ok, Log.t()} | {:error, Ecto.Changeset.t()}
  def log(user_id, action, resource_type, resource_id \\ nil, metadata \\ %{}) do
    %Log{}
    |> Log.changeset(%{
      user_id: user_id,
      action: action,
      resource_type: resource_type,
      resource_id: resource_id,
      metadata: sanitize_metadata(metadata),
      created_at: DateTime.utc_now() |> DateTime.truncate(:second)
    })
    |> Repo.insert()
  end

  # ---------------------------------------------------------------------------
  # Querying
  # ---------------------------------------------------------------------------

  @doc """
  Queries audit logs with optional filters and pagination.

  Filters:
    - `:user_id` — filter by acting user
    - `:resource_type` — filter by resource type
    - `:action` — filter by action string
    - `:from` — filter entries created at or after this DateTime
    - `:to` — filter entries created at or before this DateTime

  Pagination:
    - `:limit` — max results (default 50, max 200)
    - `:offset` — number of results to skip (default 0)

  Returns a list of `Log` structs ordered by `created_at` descending.

  Requirements: 27.6
  """
  @spec query_logs(map()) :: [Log.t()]
  def query_logs(filters \\ %{}) do
    limit = min(Map.get(filters, :limit, 50), 200)
    offset = Map.get(filters, :offset, 0)

    Log
    |> apply_filter(:user_id, filters)
    |> apply_filter(:resource_type, filters)
    |> apply_filter(:action, filters)
    |> apply_date_filter(:from, filters)
    |> apply_date_filter(:to, filters)
    |> order_by([l], desc: l.created_at)
    |> limit(^limit)
    |> offset(^offset)
    |> Repo.all()
  end

  @doc """
  Returns the total count of audit logs matching the given filters.

  Accepts the same filter keys as `query_logs/1`.
  """
  @spec count_logs(map()) :: non_neg_integer()
  def count_logs(filters \\ %{}) do
    Log
    |> apply_filter(:user_id, filters)
    |> apply_filter(:resource_type, filters)
    |> apply_filter(:action, filters)
    |> apply_date_filter(:from, filters)
    |> apply_date_filter(:to, filters)
    |> Repo.aggregate(:count, :id)
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp apply_filter(query, :user_id, %{user_id: user_id}) when not is_nil(user_id) do
    where(query, [l], l.user_id == ^user_id)
  end

  defp apply_filter(query, :resource_type, %{resource_type: rt}) when not is_nil(rt) do
    where(query, [l], l.resource_type == ^rt)
  end

  defp apply_filter(query, :action, %{action: action}) when not is_nil(action) do
    where(query, [l], l.action == ^action)
  end

  defp apply_filter(query, _field, _filters), do: query

  defp apply_date_filter(query, :from, %{from: from}) when not is_nil(from) do
    where(query, [l], l.created_at >= ^from)
  end

  defp apply_date_filter(query, :to, %{to: to}) when not is_nil(to) do
    where(query, [l], l.created_at <= ^to)
  end

  defp apply_date_filter(query, _key, _filters), do: query

  # Strip any sensitive keys that must never appear in audit metadata.
  @sensitive_keys ~w(password password_hash token secret otp code backup_codes)
  defp sanitize_metadata(metadata) when is_map(metadata) do
    Map.drop(metadata, @sensitive_keys ++ Enum.map(@sensitive_keys, &String.to_atom/1))
  end

  defp sanitize_metadata(_), do: %{}
end
