defmodule ZenyWeb.Schema.Types.VenueConnection do
  @moduledoc """
  Absinthe Relay connection and edge types for Venue.

  Requirements: 35.2 (cursor-only pagination)
  """

  use Absinthe.Schema.Notation
  use Absinthe.Relay.Schema.Notation, :modern

  connection :venue, node_type: :venue do
    edge do
    end
  end
end
