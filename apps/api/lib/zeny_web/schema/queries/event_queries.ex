defmodule ZenyWeb.Schema.Queries.EventQueries do
  @moduledoc """
  GraphQL query definitions for events and venues.

  Requirements: 12.1, 13.2, 14.1, 15.1, 15.2, 15.3, 56.4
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
    field :events, non_null(list_of(non_null(:event))) do
      arg :filter, :events_filter_input
      arg :search, :string
      resolve &EventResolver.list_events/3
    end

    @desc "Get a single venue by ID"
    field :venue, :venue do
      arg :id, non_null(:id)
      resolve &EventResolver.get_venue/3
    end

    @desc "List venues for a company"
    field :venues, non_null(list_of(non_null(:venue))) do
      arg :company_id, non_null(:id)
      arg :limit, :integer
      arg :offset, :integer
      resolve &EventResolver.list_venues/3
    end
  end
end
