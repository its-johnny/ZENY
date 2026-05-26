defmodule ZenyWeb.Resolvers.EventResolver do
  @moduledoc """
  GraphQL resolvers for event and venue queries and mutations.

  Requirements: 12.1, 12.4, 13.3, 13.4, 13.5, 14.1, 14.5, 14.6, 35.2, 35.3
  """

  import Ecto.Query

  alias Zeny.Events
  alias Zeny.Events.Event
  alias Zeny.Venues
  alias Zeny.Venues.Venue
  alias ZenyWeb.Resolvers.Pagination

  # ---------------------------------------------------------------------------
  # Venue queries
  # ---------------------------------------------------------------------------

  @doc "Returns a venue by ID."
  def get_venue(_parent, %{id: id}, _ctx) do
    case Venues.get_venue(id) do
      nil -> {:error, "not_found"}
      venue -> {:ok, venue}
    end
  end

  @doc "Lists venues for a company with cursor-based pagination."
  def list_venues(_parent, args, _ctx) do
    company_id = Map.get(args, :company_id)
    first = min(Map.get(args, :first, 20), 100)
    after_cursor = Map.get(args, :after)

    query =
      from(v in Venue,
        where: v.company_id == ^company_id,
        order_by: [asc: v.id]
      )

    {:ok, {items, has_next_page}} = Pagination.paginate(query, first, after_cursor, & &1.id)
    {:ok, build_connection(items, has_next_page)}
  end

  # ---------------------------------------------------------------------------
  # Venue mutations
  # ---------------------------------------------------------------------------

  @doc "Creates a new venue. Requires MANAGER role."
  def create_venue(_parent, %{company_id: company_id, input: input}, %{
        context: %{current_user: user}
      }) do
    case Venues.create_venue(user, company_id, input) do
      {:ok, venue} -> {:ok, venue}
      {:error, :unauthorized} -> {:error, "unauthorized"}
      {:error, %Ecto.Changeset{} = cs} -> {:error, format_errors(cs)}
    end
  end

  def create_venue(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Updates a venue. Requires MANAGER role."
  def update_venue(_parent, %{venue_id: venue_id, input: input}, %{
        context: %{current_user: user}
      }) do
    case Venues.update_venue(user, venue_id, input) do
      {:ok, venue} -> {:ok, venue}
      {:error, :not_found} -> {:error, "not_found"}
      {:error, :unauthorized} -> {:error, "unauthorized"}
      {:error, %Ecto.Changeset{} = cs} -> {:error, format_errors(cs)}
    end
  end

  def update_venue(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Deletes a venue. Requires MANAGER role."
  def delete_venue(_parent, %{venue_id: venue_id}, %{context: %{current_user: user}}) do
    case Venues.delete_venue(user, venue_id) do
      {:ok, _} -> {:ok, true}
      {:error, :not_found} -> {:error, "not_found"}
      {:error, :unauthorized} -> {:error, "unauthorized"}
    end
  end

  def delete_venue(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  # ---------------------------------------------------------------------------
  # Event queries
  # ---------------------------------------------------------------------------

  @doc "Returns an event by ID. Accepts both raw UUID and Relay Global ID."
  def get_event(_parent, %{id: id}, _ctx) do
    # Relay Global IDs are base64-encoded "Type:uuid". Decode if needed.
    raw_id = decode_id(id)

    case Events.get_event(raw_id) do
      nil -> {:error, "not_found"}
      event -> {:ok, event}
    end
  end

  # Decodes a Relay Global ID (base64 "Type:uuid") to the raw UUID.
  # If the input is already a valid UUID, returns it unchanged.
  defp decode_id(id) do
    case Base.decode64(id) do
      {:ok, decoded} ->
        case String.split(decoded, ":", parts: 2) do
          [_type, uuid] -> uuid
          _ -> id
        end

      :error ->
        id
    end
  end

  @doc """
  Lists events with optional filters and cursor-based pagination.

  When `search` argument is provided, delegates to Meilisearch full-text search
  with automatic fallback to database query if Meilisearch is unavailable.
  Public callers (no auth) see only published events.
  Authenticated managers can filter by visibility.

  Requirements: 56.4, 56.6, 56.7
  """
  def list_events(_parent, args, ctx) do
    filter = Map.get(args, :filter, %{})
    search_query = Map.get(args, :search) || Map.get(filter, :search)
    first = min(Map.get(args, :first, 20), 100)
    after_cursor = Map.get(args, :after)

    if search_query && search_query != "" do
      list_events_by_search(search_query, filter, first)
    else
      query = build_event_query(filter, ctx)
      {:ok, {items, has_next_page}} = Pagination.paginate(query, first, after_cursor, & &1.id)
      {:ok, build_connection(items, has_next_page)}
    end
  end

  @doc "Search events using Meilisearch full-text search. Delegates to list_events/3."
  def search_events(parent, args, ctx) do
    list_events(parent, args, ctx)
  end

  @doc """
  Returns the current user's tickets via the Tickets context.
  Uses the Relay connection format for cursor pagination.
  """
  def list_my_tickets(_parent, args, %{context: %{current_user: user}}) do
    first = min(Map.get(args, :first, 20), 100)

    # Tickets are ordered by inserted_at desc. We use a simple offset cursor
    # (base64-encoded integer) since tickets don't have a natural UUID ordering.
    offset =
      case Map.get(args, :after) do
        nil -> 0
        cursor ->
          # Decode defensively: a tampered cursor must yield offset 0 rather than
          # raising (Base.url_decode64/String.to_integer would crash the request).
          with {:ok, bin} <- Base.url_decode64(cursor),
               {int, ""} <- Integer.parse(bin),
               true <- int >= 0 do
            int
          else
            _ -> 0
          end
      end

    tickets = Zeny.Tickets.list_user_tickets(user.id, limit: first + 1, offset: offset)
    has_next = length(tickets) > first
    page = Enum.take(tickets, first)

    edges =
      page
      |> Enum.with_index(offset)
      |> Enum.map(fn {ticket, idx} ->
        %{node: ticket, cursor: Base.url_encode64(Integer.to_string(idx + 1))}
      end)

    end_cursor = if edges != [], do: List.last(edges).cursor, else: nil

    {:ok, %{
      edges: edges,
      page_info: %{has_next_page: has_next, end_cursor: end_cursor}
    }}
  end

  def list_my_tickets(_parent, _args, _ctx) do
    {:error, :unauthenticated}
  end

  @doc """
  Lists all events across the authenticated user's companies.
  Includes all visibility states (draft, published, archived).
  Requires authentication with at least MANAGER role in one company.

  Requirements: 35.2
  """
  def list_my_company_events(_parent, args, %{context: %{current_user: user}}) do
    first = min(Map.get(args, :first, 20), 100)
    after_cursor = Map.get(args, :after)
    filter = Map.get(args, :filter, %{})

    # Get all company IDs where the user has a role
    company_ids =
      Zeny.Authorization.list_company_roles(user.id)
      |> Enum.map(& &1.company_id)

    if Enum.empty?(company_ids) do
      {:ok, build_connection([], false)}
    else
      query =
        from(e in Event,
          where: e.company_id in ^company_ids,
          order_by: [asc: e.id]
        )
        |> apply_category_filter(Map.get(filter, :category))
        |> apply_visibility_filter(Map.get(filter, :visibility) |> maybe_visibility_string())
        |> apply_from_date_filter(Map.get(filter, :from_date))
        |> apply_to_date_filter(Map.get(filter, :to_date))

      {:ok, {items, has_next_page}} = Pagination.paginate(query, first, after_cursor, & &1.id)
      {:ok, build_connection(items, has_next_page)}
    end
  end

  def list_my_company_events(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  # ---------------------------------------------------------------------------
  # Event mutations
  # ---------------------------------------------------------------------------

  @doc "Creates a new event in draft state. Requires MANAGER role."
  def create_event(_parent, %{company_id: company_id, input: input}, %{
        context: %{current_user: user}
      }) do
    case Events.create_event(user, company_id, input) do
      {:ok, event} -> {:ok, event}
      {:error, :unauthorized} -> {:error, "unauthorized"}
      {:error, %Ecto.Changeset{} = cs} -> {:error, format_errors(cs)}
    end
  end

  def create_event(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Updates an event's fields. Requires MANAGER role."
  def update_event(_parent, %{event_id: event_id, input: input}, %{
        context: %{current_user: user}
      }) do
    case Events.update_event(user, event_id, input) do
      {:ok, event} -> {:ok, event}
      {:error, :not_found} -> {:error, "not_found"}
      {:error, :unauthorized} -> {:error, "unauthorized"}
      {:error, %Ecto.Changeset{} = cs} -> {:error, format_errors(cs)}
    end
  end

  def update_event(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Publishes an event. Requires MANAGER role."
  def publish_event(_parent, %{event_id: event_id}, %{context: %{current_user: user}}) do
    case Events.publish_event(user, event_id) do
      {:ok, event} -> {:ok, event}
      {:error, :not_found} -> {:error, "not_found"}
      {:error, :unauthorized} -> {:error, "unauthorized"}
    end
  end

  def publish_event(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Archives an event. Requires MANAGER role."
  def archive_event(_parent, %{event_id: event_id}, %{context: %{current_user: user}}) do
    case Events.archive_event(user, event_id) do
      {:ok, event} -> {:ok, event}
      {:error, :not_found} -> {:error, "not_found"}
      {:error, :unauthorized} -> {:error, "unauthorized"}
    end
  end

  def archive_event(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Deletes an event. Requires MANAGER role."
  def delete_event(_parent, %{event_id: event_id}, %{context: %{current_user: user}}) do
    case Events.delete_event(user, event_id) do
      {:ok, _} -> {:ok, true}
      {:error, :not_found} -> {:error, "not_found"}
      {:error, :unauthorized} -> {:error, "unauthorized"}
    end
  end

  def delete_event(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp list_events_by_search(search_query, filter, first) do
    params = build_search_params(search_query, filter, first + 1)

    case Events.search_events(params) do
      {:ok, items} ->
        has_next_page = length(items) > first
        items = if has_next_page, do: Enum.take(items, first), else: items
        {:ok, build_connection(items, has_next_page)}

      error ->
        error
    end
  end

  defp build_event_query(filter, ctx) do
    visibility = resolve_visibility(Map.get(filter, :visibility), ctx)

    from(e in Event, order_by: [asc: e.id])
    |> apply_company_filter(Map.get(filter, :company_id))
    |> apply_category_filter(Map.get(filter, :category))
    |> apply_visibility_filter(visibility)
    |> apply_from_date_filter(Map.get(filter, :from_date))
    |> apply_to_date_filter(Map.get(filter, :to_date))
  end

  defp resolve_visibility(nil, %{context: %{current_user: _}}), do: nil
  defp resolve_visibility(nil, _ctx), do: "published"
  defp resolve_visibility(vis, _ctx), do: visibility_to_string(vis)

  defp apply_company_filter(query, nil), do: query
  defp apply_company_filter(query, id), do: where(query, [e], e.company_id == ^id)

  defp apply_category_filter(query, nil), do: query
  defp apply_category_filter(query, cat), do: where(query, [e], e.category == ^cat)

  defp apply_visibility_filter(query, nil), do: query
  defp apply_visibility_filter(query, vis), do: where(query, [e], e.visibility == ^vis)

  defp apply_from_date_filter(query, nil), do: query
  defp apply_from_date_filter(query, from), do: where(query, [e], e.start_date >= ^from)

  defp apply_to_date_filter(query, nil), do: query
  defp apply_to_date_filter(query, to), do: where(query, [e], e.start_date <= ^to)

  defp build_search_params(query, filter, limit) do
    %{
      query: query,
      category: Map.get(filter, :category),
      from_date: Map.get(filter, :from_date),
      to_date: Map.get(filter, :to_date),
      company_id: Map.get(filter, :company_id),
      limit: limit,
      offset: 0
    }
  end

  defp build_connection(items, has_next_page) do
    edges =
      Enum.map(items, fn item ->
        cursor = Pagination.cursor_encode(item.id)
        %{node: item, cursor: cursor}
      end)

    page_info = %{
      has_next_page: has_next_page,
      has_previous_page: false,
      start_cursor: items |> List.first() |> then(&(&1 && Pagination.cursor_encode(&1.id))),
      end_cursor: items |> List.last() |> then(&(&1 && Pagination.cursor_encode(&1.id)))
    }

    %{edges: edges, page_info: page_info}
  end

  defp visibility_to_string(:draft), do: "draft"
  defp visibility_to_string(:published), do: "published"
  defp visibility_to_string(:archived), do: "archived"
  defp visibility_to_string(v) when is_binary(v), do: v

  defp maybe_visibility_string(nil), do: nil
  defp maybe_visibility_string(v), do: visibility_to_string(v)

  defp format_errors(%Ecto.Changeset{} = changeset) do
    Ecto.Changeset.traverse_errors(changeset, fn {msg, opts} ->
      Enum.reduce(opts, msg, fn {key, value}, acc ->
        String.replace(acc, "%{#{key}}", to_string(value))
      end)
    end)
    |> Enum.map_join("; ", fn {field, messages} ->
      "#{field}: #{Enum.join(messages, ", ")}"
    end)
  end
end
