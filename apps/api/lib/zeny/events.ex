defmodule Zeny.Events do
  @moduledoc """
  Context module for event management operations.

  Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7,
                13.1, 13.3, 13.4, 13.5, 13.7, 15.1, 15.2, 15.3,
                56.2, 56.3, 56.4, 56.5, 56.6, 56.7
  """

  import Ecto.Query

  alias Zeny.Audit
  alias Zeny.Authorization
  alias Zeny.Events.Event
  alias Zeny.Repo
  alias Zeny.Search
  alias Zeny.Workers.SearchIndexWorker

  require Logger

  # ---------------------------------------------------------------------------
  # Queries
  # ---------------------------------------------------------------------------

  @doc "Gets an event by ID. Returns nil if not found."
  @spec get_event(binary()) :: Event.t() | nil
  def get_event(id), do: Repo.get(Event, id)

  @doc """
  Lists events with optional filters and pagination.

  Accepts `opts`:
    - `:company_id` — filter by company
    - `:category` — filter by category string
    - `:visibility` — filter by visibility (\"draft\", \"published\", \"archived\")
    - `:from_date` — filter events starting on or after this datetime
    - `:to_date` — filter events starting on or before this datetime
    - `:limit` — max results (default 50)
    - `:offset` — skip N results (default 0)
    - `:sort` — :start_date_asc (default) or :start_date_desc

  Requirements: 15.1, 15.2, 15.3, 15.5, 15.6
  """
  @spec list_events(keyword()) :: [Event.t()]
  def list_events(opts \\ []) do
    limit = Keyword.get(opts, :limit, 50)
    offset = Keyword.get(opts, :offset, 0)
    sort = Keyword.get(opts, :sort, :start_date_asc)

    base_query()
    |> apply_company_filter(opts)
    |> apply_category_filter(opts)
    |> apply_visibility_filter(opts)
    |> apply_date_filters(opts)
    |> apply_sort(sort)
    |> limit(^limit)
    |> offset(^offset)
    |> Repo.all()
  end

  @doc """
  Lists only published events (public-facing).

  Requirements: 13.2, 15.1
  """
  @spec list_public_events(keyword()) :: [Event.t()]
  def list_public_events(opts \\ []) do
    list_events(Keyword.put(opts, :visibility, "published"))
  end

  @doc """
  Lists all published events without pagination.
  Used by the search sync worker to reindex the full catalogue.

  Requirements: 56.7
  """
  @spec list_published_events() :: [Event.t()]
  def list_published_events do
    base_query()
    |> where([e], e.visibility == "published")
    |> order_by([e], asc: e.start_date)
    |> Repo.all()
  end

  @doc """
  Searches published events using Meilisearch full-text search.
  Falls back to database query if Meilisearch is unavailable.

  Accepted params:
    - `:query`      — full-text query string
    - `:category`   — filter by category string (optional)
    - `:from_date`  — `%DateTime{}` lower bound on start_date (optional)
    - `:to_date`    — `%DateTime{}` upper bound on start_date (optional)
    - `:company_id` — filter by company UUID (optional)
    - `:limit`      — page size, default 20 (optional)
    - `:offset`     — page offset, default 0 (optional)

  Requirements: 56.4, 56.5, 56.6, 56.7
  """
  @spec search_events(map()) :: {:ok, [Event.t()]}
  def search_events(params) do
    case Search.search_events(params) do
      {:ok, hits} ->
        ids = Enum.map(hits, & &1["id"])

        events =
          from(e in Event, where: e.id in ^ids and e.visibility == "published")
          |> Repo.all()
          |> Enum.sort_by(fn e -> Enum.find_index(ids, &(&1 == e.id)) end)

        {:ok, events}

      {:error, :unavailable} ->
        Logger.warning("Meilisearch unavailable, falling back to database search")

        events =
          list_public_events(
            category: Map.get(params, :category),
            from_date: Map.get(params, :from_date),
            to_date: Map.get(params, :to_date),
            company_id: Map.get(params, :company_id),
            limit: Map.get(params, :limit, 20),
            offset: Map.get(params, :offset, 0)
          )

        {:ok, events}
    end
  end

  # ---------------------------------------------------------------------------
  # Event creation
  # ---------------------------------------------------------------------------

  @doc """
  Creates a new event for a company.

  The requesting user must have at least MANAGER role for the company.
  Initial visibility is always \"draft\".

  Returns `{:ok, event}`, `{:error, :unauthorized}`, or `{:error, changeset}`.

  Requirements: 12.1, 12.2, 12.3, 12.5
  """
  @spec create_event(struct(), binary(), map()) ::
          {:ok, Event.t()} | {:error, :unauthorized} | {:error, Ecto.Changeset.t()}
  def create_event(user, company_id, attrs) do
    if Authorization.has_permission?(user, company_id, "MANAGER") do
      attrs_with_company =
        attrs
        |> Map.put(:company_id, company_id)
        |> Map.put(:visibility, "draft")

      %Event{}
      |> Event.creation_changeset(attrs_with_company)
      |> Repo.insert()
    else
      {:error, :unauthorized}
    end
  end

  # ---------------------------------------------------------------------------
  # Event update
  # ---------------------------------------------------------------------------

  @doc """
  Updates an event's fields.

  The requesting user must have at least MANAGER role for the event's company.

  Returns `{:ok, event}`, `{:error, :not_found}`, `{:error, :unauthorized}`,
  or `{:error, changeset}`.

  Requirements: 12.4, 12.6, 12.7
  """
  @spec update_event(struct(), binary(), map()) ::
          {:ok, Event.t()}
          | {:error, :not_found}
          | {:error, :unauthorized}
          | {:error, Ecto.Changeset.t()}
  def update_event(user, event_id, attrs) do
    case get_event(event_id) do
      nil -> {:error, :not_found}
      event -> do_update_event(user, event, attrs)
    end
  end

  defp do_update_event(user, event, attrs) do
    if Authorization.has_permission?(user, event.company_id, "MANAGER") do
      event
      |> Event.update_changeset(attrs)
      |> Repo.update()
    else
      {:error, :unauthorized}
    end
  end

  # ---------------------------------------------------------------------------
  # Visibility management
  # ---------------------------------------------------------------------------

  @doc """
  Publishes an event (draft -> published).

  The requesting user must have at least MANAGER role for the event's company.

  Returns `{:ok, event}`, `{:error, :not_found}`, or `{:error, :unauthorized}`.

  Requirements: 13.1, 13.3, 13.7
  """
  @spec publish_event(struct(), binary()) ::
          {:ok, Event.t()} | {:error, :not_found} | {:error, :unauthorized}
  def publish_event(user, event_id) do
    change_visibility(user, event_id, "published", "event_published")
  end

  @doc """
  Archives an event (published -> archived).

  The requesting user must have at least MANAGER role for the event's company.

  Returns `{:ok, event}`, `{:error, :not_found}`, or `{:error, :unauthorized}`.

  Requirements: 13.4, 13.7
  """
  @spec archive_event(struct(), binary()) ::
          {:ok, Event.t()} | {:error, :not_found} | {:error, :unauthorized}
  def archive_event(user, event_id) do
    change_visibility(user, event_id, "archived", "event_archived")
  end

  defp change_visibility(user, event_id, new_visibility, audit_action) do
    case get_event(event_id) do
      nil -> {:error, :not_found}
      event -> do_change_visibility(user, event, new_visibility, audit_action)
    end
  end

  defp do_change_visibility(user, event, new_visibility, audit_action) do
    if Authorization.has_permission?(user, event.company_id, "MANAGER") do
      apply_visibility_change(user, event, new_visibility, audit_action)
    else
      {:error, :unauthorized}
    end
  end

  defp apply_visibility_change(user, event, new_visibility, audit_action) do
    case event |> Event.visibility_changeset(new_visibility) |> Repo.update() do
      {:ok, _updated} = result ->
        Audit.log(user.id, audit_action, "event", event.id, %{
          previous_visibility: event.visibility,
          new_visibility: new_visibility
        })

        schedule_search_update(new_visibility, event.id)
        result

      error ->
        error
    end
  end

  defp schedule_search_update("published", event_id) do
    case SearchIndexWorker.new_index(event_id) |> Oban.insert() do
      {:ok, _} -> :ok
      {:error, reason} -> Logger.warning("Failed to schedule search index for #{event_id}: #{inspect(reason)}")
    end
  end

  defp schedule_search_update("archived", event_id) do
    case SearchIndexWorker.new_remove(event_id) |> Oban.insert() do
      {:ok, _} -> :ok
      {:error, reason} -> Logger.warning("Failed to schedule search remove for #{event_id}: #{inspect(reason)}")
    end
  end

  defp schedule_search_update(_visibility, _event_id), do: :ok

  # ---------------------------------------------------------------------------
  # Event deletion
  # ---------------------------------------------------------------------------

  @doc """
  Deletes an event.

  The requesting user must have at least MANAGER role for the event's company.

  Returns `{:ok, event}`, `{:error, :not_found}`, or `{:error, :unauthorized}`.

  Requirements: 13.5
  """
  @spec delete_event(struct(), binary()) ::
          {:ok, Event.t()} | {:error, :not_found} | {:error, :unauthorized}
  def delete_event(user, event_id) do
    case get_event(event_id) do
      nil -> {:error, :not_found}
      event -> do_delete_event(user, event)
    end
  end

  defp do_delete_event(user, event) do
    if Authorization.has_permission?(user, event.company_id, "MANAGER") do
      case Repo.delete(event) do
        {:ok, _} = result ->
          schedule_search_update("archived", event.id)
          result

        error ->
          error
      end
    else
      {:error, :unauthorized}
    end
  end

  # ---------------------------------------------------------------------------
  # Private query helpers
  # ---------------------------------------------------------------------------

  defp base_query, do: from(e in Event)

  defp apply_company_filter(query, opts) do
    case Keyword.get(opts, :company_id) do
      nil -> query
      company_id -> where(query, [e], e.company_id == ^company_id)
    end
  end

  defp apply_category_filter(query, opts) do
    case Keyword.get(opts, :category) do
      nil -> query
      category -> where(query, [e], e.category == ^category)
    end
  end

  defp apply_visibility_filter(query, opts) do
    case Keyword.get(opts, :visibility) do
      nil -> query
      visibility -> where(query, [e], e.visibility == ^visibility)
    end
  end

  defp apply_date_filters(query, opts) do
    query
    |> maybe_filter_from_date(Keyword.get(opts, :from_date))
    |> maybe_filter_to_date(Keyword.get(opts, :to_date))
  end

  defp maybe_filter_from_date(query, nil), do: query
  defp maybe_filter_from_date(query, from), do: where(query, [e], e.start_date >= ^from)

  defp maybe_filter_to_date(query, nil), do: query
  defp maybe_filter_to_date(query, to), do: where(query, [e], e.start_date <= ^to)

  defp apply_sort(query, :start_date_desc), do: order_by(query, [e], desc: e.start_date)
  defp apply_sort(query, _), do: order_by(query, [e], asc: e.start_date)
end
