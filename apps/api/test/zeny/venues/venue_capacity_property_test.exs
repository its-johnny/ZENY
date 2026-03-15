defmodule Zeny.Venues.VenueCapacityPropertyTest do
  use Zeny.DataCase, async: true
  use ExUnitProperties

  alias Zeny.Venues.Venue

  @moduledoc """
  Property-based tests for venue capacity validation.

  Property 27: Venue capacity validation
  Validates: Requirements 14.3
  """

  @moduletag timeout: 120_000

  # ---------------------------------------------------------------------------
  # Generators
  # ---------------------------------------------------------------------------

  defp positive_capacity_gen do
    positive_integer()
  end

  defp non_positive_capacity_gen do
    gen all n <- integer(-1_000_000..0) do
      n
    end
  end

  defp base_attrs do
    %{
      company_id: Ecto.UUID.generate(),
      name: "Test Venue",
      address: "123 Main St"
    }
  end

  # ---------------------------------------------------------------------------
  # Property 27: Venue capacity validation
  # Validates: Requirements 14.3
  # ---------------------------------------------------------------------------

  @tag :property
  property "positive capacity values are accepted" do
    check all capacity <- positive_capacity_gen(), max_runs: 50 do
      attrs = Map.put(base_attrs(), :capacity, capacity)
      changeset = Venue.creation_changeset(%Venue{}, attrs)

      assert changeset.valid?,
             "Expected capacity #{capacity} to be valid, got errors: #{inspect(changeset.errors)}"

      refute Keyword.has_key?(changeset.errors, :capacity)
    end
  end

  @tag :property
  property "non-positive capacity values are rejected" do
    check all capacity <- non_positive_capacity_gen(), max_runs: 50 do
      attrs = Map.put(base_attrs(), :capacity, capacity)
      changeset = Venue.creation_changeset(%Venue{}, attrs)

      refute changeset.valid?,
             "Expected capacity #{capacity} to be invalid"

      assert Keyword.has_key?(changeset.errors, :capacity),
             "Expected :capacity error for value #{capacity}"
    end
  end

  @tag :property
  property "nil capacity is accepted (capacity is optional)" do
    check all _n <- constant(nil), max_runs: 5 do
      attrs = Map.put(base_attrs(), :capacity, nil)
      changeset = Venue.creation_changeset(%Venue{}, attrs)

      refute Keyword.has_key?(changeset.errors, :capacity)
    end
  end
end
