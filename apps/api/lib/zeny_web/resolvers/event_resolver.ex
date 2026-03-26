defmodule ZenyWeb.Resolvers.EventResolver do
  @moduledoc """
  GraphQL resolvers for event and venue queries and mutations.

  Requirements: 12.1, 12.4, 13.3, 13.4, 13.5, 14.1, 14.5, 14.6, 35.2, 35.3
  """

  alias Zeny.Events
  alias Zeny.Venues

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

  @doc "Lists venues for a company."
  def list_venues(_parent, args, _ctx) do
    company_id = Map.get(args, :company_id)
    opts = build_pagination_opts(args)
    {:ok, Venues.list_venues(company_id, opts)}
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

  @doc "Returns an event by ID."
  def get_event(_parent, %{id: id}, _ctx) do
    case Events.get_event(id) do
      nil -> {:error, "not_found"}
      event -> {:ok, event}
    end
  end

  @doc """
  Lists events with optional filters.

  When `search` argument is provided, delegates to Meilisearch full-text search
  with automatic fallback to database query if Meilisearch is unavailable.
  Public callers (no auth) see only published events.
  Authenticated managers can filter by visibility.

  Requirements: 56.4, 56.6, 56.7
  """
  def list_events(_parent, args, ctx) do
    filter = Map.get(args, :filter, %{})
    search_query = Map.get(args, :search)

    if search_query && search_query != "" do
      params = build_search_params(search_query, filter)
      Events.search_events(params)
    else
      opts = build_event_opts(filter, ctx)
      {:ok, Events.list_events(opts)}
    end
  end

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

  defp build_pagination_opts(args) do
    []
    |> maybe_put(:limit, Map.get(args, :limit))
    |> maybe_put(:offset, Map.get(args, :offset))
  end

  defp build_event_opts(filter, ctx) do
    base =
      []
      |> maybe_put(:company_id, Map.get(filter, :company_id))
      |> maybe_put(:category, Map.get(filter, :category))
      |> maybe_put(:from_date, Map.get(filter, :from_date))
      |> maybe_put(:to_date, Map.get(filter, :to_date))
      |> maybe_put(:limit, Map.get(filter, :limit))
      |> maybe_put(:offset, Map.get(filter, :offset))
      |> maybe_put(:sort, coerce_sort(Map.get(filter, :sort)))

    # Visibility: authenticated users can filter; unauthenticated see only published
    case {Map.get(filter, :visibility), ctx} do
      {nil, %{context: %{current_user: _}}} ->
        base

      {nil, _} ->
        Keyword.put(base, :visibility, "published")

      {vis, _} ->
        Keyword.put(base, :visibility, visibility_to_string(vis))
    end
  end

  defp maybe_put(opts, _key, nil), do: opts
  defp maybe_put(opts, key, value), do: Keyword.put(opts, key, value)

  defp coerce_sort(:start_date_asc), do: :start_date_asc
  defp coerce_sort(:start_date_desc), do: :start_date_desc
  defp coerce_sort(_), do: nil

  defp visibility_to_string(:draft), do: "draft"
  defp visibility_to_string(:published), do: "published"
  defp visibility_to_string(:archived), do: "archived"
  defp visibility_to_string(v) when is_binary(v), do: v

  defp build_search_params(query, filter) do
    %{
      query: query,
      category: Map.get(filter, :category),
      from_date: Map.get(filter, :from_date),
      to_date: Map.get(filter, :to_date),
      company_id: Map.get(filter, :company_id),
      limit: Map.get(filter, :limit, 20),
      offset: Map.get(filter, :offset, 0)
    }
  end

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
