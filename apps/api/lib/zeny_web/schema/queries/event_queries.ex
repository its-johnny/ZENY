defmodule ZenyWeb.Schema.Queries.EventQueries do
  @moduledoc """
  GraphQL query definitions for events and venues.

  Requirements: 12.1, 13.2, 14.1, 15.1, 15.2, 15.3, 35.2, 56.4
  """

  use Absinthe.Schema.Notation

  alias ZenyWeb.Resolvers.EventResolver

  object :event_queries do
    @desc "Get a single event by ID"
    field :event, :event do
      arg :id, non_null(:id)
      resolve &EventResolver.get_event/3
    end

    @desc "List events with optional filters. Pass `search` for full-text search (falls back to DB if Meilisearch unavailable)."
    field :events, non_null(:event_connection) do
      arg :filter, :events_filter_input
      arg :search, :string
      arg :first, :integer
      arg :after, :string
      resolve &EventResolver.list_events/3
    end

    @desc "Search events using Meilisearch full-text search with cursor pagination."
    field :search_events, non_null(:event_connection) do
      arg :filter, :events_filter_input
      arg :search, :string
      arg :first, :integer
      arg :after, :string
      resolve &EventResolver.search_events/3
    end

    @desc "Get a single venue by ID"
    field :venue, :venue do
      arg :id, non_null(:id)
      resolve &EventResolver.get_venue/3
    end

    @desc "List venues for a company"
    field :venues, non_null(:venue_connection) do
      arg :company_id, non_null(:id)
      arg :first, :integer
      arg :after, :string
      resolve &EventResolver.list_venues/3
    end

    @desc "Get the current user's tickets"
    field :my_tickets, non_null(:ticket_connection) do
      arg :first, :integer
      arg :after, :string
      resolve &EventResolver.list_my_tickets/3
    end

    @desc """
    List all events across the authenticated user's companies.
    Includes all visibility states (draft, published, archived).
    Requires authentication with at least MANAGER role in one company.
    """
    field :my_company_events, non_null(:event_connection) do
      arg :first, :integer
      arg :after, :string
      arg :filter, :events_filter_input
      resolve &EventResolver.list_my_company_events/3
    end
  end
end
