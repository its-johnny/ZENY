defmodule Zeny.Events do
  @moduledoc """
  Context module for event management operations.

  Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7,
                13.1, 13.3, 13.4, 13.5, 13.7, 15.1, 15.2, 15.3
  """

  import Ecto.Query

  alias Zeny.Audit
  alias Zeny.Authorization
  alias Zeny.Events.Event
  alias Zeny.Repo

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
      nil ->
        {:error, :not_found}

      event ->
        if Authorization.has_permission?(user, event.company_id, "MANAGER") do
          case event |> Event.visibility_changeset(new_visibility) |> Repo.update() do
            {:ok, _updated} = result ->
              Audit.log(user.id, audit_action, "event", event_id, %{
                previous_visibility: event.visibility,
                new_visibility: new_visibility
              })

              result

            error ->
              error
          end
        else
          {:error, :unauthorized}
        end
    end
  end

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
      Repo.delete(event)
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
