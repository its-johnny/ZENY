defmodule ZenyWeb.Schema.Types.EventTypes do
  @moduledoc """
  GraphQL type definitions for event and venue management.

  Requirements: 12.1, 13.1, 14.1, 35.1, 35.5
  """

  use Absinthe.Schema.Notation
  use Absinthe.Relay.Schema.Notation, :modern

  @desc "Event visibility state"
  enum :event_visibility do
    value :draft, description: "Not yet published — only visible to managers"
    value :published, description: "Publicly visible and discoverable"
    value :archived, description: "No longer active — hidden from public"
  end

  @desc "Venue seating layout type"
  enum :venue_layout_type do
    value :general_admission, description: "Open floor, no assigned seats"
    value :seated, description: "Assigned seating"
    value :mixed, description: "Combination of seated and standing areas"
  end

  @desc "Sort order for event listings"
  enum :event_sort do
    value :start_date_asc, description: "Earliest events first (default)"
    value :start_date_desc, description: "Latest events first"
  end

  @desc "A venue where events are held"
  node object :venue do
    field :name, non_null(:string)
    field :address, non_null(:string)
    field :capacity, :integer
    field :layout_type, :venue_layout_type do
      resolve fn venue, _, _ ->
        case venue.layout_type do
          nil -> {:ok, nil}
          val when is_atom(val) -> {:ok, val}
          val when is_binary(val) -> {:ok, String.to_existing_atom(val)}
        end
      end
    end
    field :latitude, :float do
      resolve fn venue, _, _ ->
        case venue.latitude do
          nil -> {:ok, nil}
          %Decimal{} = d -> {:ok, Decimal.to_float(d)}
          val -> {:ok, val}
        end
      end
    end
    field :longitude, :float do
      resolve fn venue, _, _ ->
        case venue.longitude do
          nil -> {:ok, nil}
          %Decimal{} = d -> {:ok, Decimal.to_float(d)}
          val -> {:ok, val}
        end
      end
    end
    field :metadata, :json
    field :company_id, non_null(:id)
    field :inserted_at, non_null(:datetime)
    field :updated_at, non_null(:datetime)
  end

  @desc "An event hosted by a company"
  node object :event do
    field :title, non_null(:string)
    field :description, :string
    field :category, :string
    field :tags, non_null(list_of(non_null(:string)))
    field :start_date, non_null(:datetime)
    field :end_date, non_null(:datetime)
    # The Ecto schema stores visibility as a :string; convert to atom so
    # Absinthe's enum serializer (which uses atom keys) can resolve it.
    field :visibility, non_null(:event_visibility) do
      resolve fn event, _, _ -> {:ok, String.to_existing_atom(event.visibility)} end
    end
    field :metadata, :json
    field :company_id, non_null(:id)
    field :venue_id, :id
    field :inserted_at, non_null(:datetime)
    field :updated_at, non_null(:datetime)

    # Alias for frontend compatibility (Ecto uses inserted_at, clients expect createdAt)
    field :created_at, non_null(:datetime) do
      resolve fn event, _, _ -> {:ok, event.inserted_at} end
    end

    # Nested relations — loaded lazily via Repo.preload when requested.
    @desc "The company that owns this event"
    field :company, non_null(:company) do
      resolve fn event, _, _ ->
        case Zeny.Repo.preload(event, :company) do
          %{company: nil} -> {:error, :company_not_found}
          %{company: company} -> {:ok, company}
        end
      end
    end

    @desc "The venue where this event takes place (optional)"
    field :venue, :venue do
      resolve fn event, _, _ ->
        cond do
          is_nil(event.venue_id) -> {:ok, nil}
          true ->
            case Zeny.Repo.preload(event, :venue) do
              %{venue: venue} -> {:ok, venue}
            end
        end
      end
    end

    @desc "List of ticket types for this event"
    field :ticket_types, non_null(list_of(non_null(:ticket_type))) do
      resolve fn event, _, _ ->
        {:ok, Zeny.Tickets.list_ticket_types(event.id)}
      end
    end
  end

  @desc "A ticket for an event"
  node object :ticket do
    field :event_id, non_null(:id) do
      resolve fn ticket, _, _ ->
        ticket = Zeny.Repo.preload(ticket, :ticket_type)
        {:ok, ticket.ticket_type.event_id}
      end
    end

    field :user_id, non_null(:id)

    field :status, non_null(:string)

    field :qr_code_hash, :string

    field :validated_at, :datetime

    field :ticket_type, :ticket_type do
      resolve fn ticket, _, _ ->
        {:ok, Zeny.Repo.preload(ticket, :ticket_type).ticket_type}
      end
    end

    field :event, :event do
      resolve fn ticket, _, _ ->
        ticket = Zeny.Repo.preload(ticket, ticket_type: :event)

        case ticket.ticket_type do
          nil -> {:ok, nil}
          %{event: event} -> {:ok, event}
        end
      end
    end

    field :inserted_at, non_null(:datetime)
    field :updated_at, non_null(:datetime)
  end

  @desc "Input for creating a new venue"
  input_object :create_venue_input do
    field :name, non_null(:string)
    field :address, non_null(:string)
    field :capacity, :integer
    field :layout_type, :venue_layout_type
    field :latitude, :float
    field :longitude, :float
    field :metadata, :json
  end

  @desc "Input for updating a venue"
  input_object :update_venue_input do
    field :name, :string
    field :address, :string
    field :capacity, :integer
    field :layout_type, :venue_layout_type
    field :latitude, :float
    field :longitude, :float
    field :metadata, :json
  end

  @desc "Input for creating a new event"
  input_object :create_event_input do
    field :title, non_null(:string)
    field :description, :string
    field :category, :string
    field :tags, list_of(non_null(:string))
    field :start_date, non_null(:datetime)
    field :end_date, non_null(:datetime)
    field :venue_id, :id
    field :metadata, :json
  end

  @desc "Input for updating an event"
  input_object :update_event_input do
    field :title, :string
    field :description, :string
    field :category, :string
    field :tags, list_of(non_null(:string))
    field :start_date, :datetime
    field :end_date, :datetime
    field :venue_id, :id
    field :metadata, :json
  end

  @desc "Input for filtering event listings"
  input_object :events_filter_input do
    field :company_id, :id
    field :category, :string
    field :visibility, :event_visibility
    field :search, :string
    field :from_date, :datetime
    field :to_date, :datetime
    field :sort, :event_sort
    field :limit, :integer
    field :offset, :integer
  end
end
