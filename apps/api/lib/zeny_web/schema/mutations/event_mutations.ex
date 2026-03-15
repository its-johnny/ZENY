defmodule ZenyWeb.Schema.Mutations.EventMutations do
  @moduledoc """
  GraphQL mutation definitions for events and venues.

  Requirements: 12.1, 12.4, 13.1, 13.3, 13.4, 13.5, 14.1, 14.5, 14.6
  """

  use Absinthe.Schema.Notation

  alias ZenyWeb.Resolvers.EventResolver

  object :event_mutations do
    @desc "Create a new event in draft state. Requires MANAGER role."
    field :create_event, non_null(:event) do
      arg :company_id, non_null(:id)
      arg :input, non_null(:create_event_input)
      resolve &EventResolver.create_event/3
    end

    @desc "Update an event's fields. Requires MANAGER role."
    field :update_event, non_null(:event) do
      arg :event_id, non_null(:id)
      arg :input, non_null(:update_event_input)
      resolve &EventResolver.update_event/3
    end

    @desc "Publish an event (draft → published). Requires MANAGER role."
    field :publish_event, non_null(:event) do
      arg :event_id, non_null(:id)
      resolve &EventResolver.publish_event/3
    end

    @desc "Archive an event (published → archived). Requires MANAGER role."
    field :archive_event, non_null(:event) do
      arg :event_id, non_null(:id)
      resolve &EventResolver.archive_event/3
    end

    @desc "Delete an event. Requires MANAGER role."
    field :delete_event, non_null(:boolean) do
      arg :event_id, non_null(:id)
      resolve &EventResolver.delete_event/3
    end

    @desc "Create a new venue. Requires MANAGER role."
    field :create_venue, non_null(:venue) do
      arg :company_id, non_null(:id)
      arg :input, non_null(:create_venue_input)
      resolve &EventResolver.create_venue/3
    end

    @desc "Update a venue. Requires MANAGER role."
    field :update_venue, non_null(:venue) do
      arg :venue_id, non_null(:id)
      arg :input, non_null(:update_venue_input)
      resolve &EventResolver.update_venue/3
    end

    @desc "Delete a venue. Requires MANAGER role."
    field :delete_venue, non_null(:boolean) do
      arg :venue_id, non_null(:id)
      resolve &EventResolver.delete_venue/3
    end
  end
end
