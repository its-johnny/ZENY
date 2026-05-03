defmodule ZenyWeb.Schema.Types.EventConnection do
  @moduledoc """
  Absinthe Relay connection and edge types for Event.

  Requirements: 35.2 (cursor-only pagination)
  """

  use Absinthe.Schema.Notation
  use Absinthe.Relay.Schema.Notation, :modern

  connection :event, node_type: :event do
    edge do
      # cursor and node are added automatically by absinthe_relay
    end
  end
end
