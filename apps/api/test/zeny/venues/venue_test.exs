defmodule Zeny.Venues.VenueTest do
  use Zeny.DataCase, async: true

  alias Zeny.Accounts
  alias Zeny.Companies
  alias Zeny.Venues
  alias Zeny.Venues.Venue

  @moduledoc """
  Unit tests for venue creation, update, deletion, and reuse.

  Requirements: 14.1, 14.2, 14.5, 14.6
  """

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp create_user(overrides \\ %{}) do
    attrs =
      Map.merge(
        %{
          email: "user#{System.unique_integer()}@example.com",
          username: "user#{System.unique_integer([:positive])}",
          password: "Password1"
        },
        overrides
      )

    {:ok, user} = Accounts.register_user(attrs)
    user
  end

  defp create_company_for(user) do
    {:ok, %{company: company}} =
      Companies.create_company(user.id, %{
        name: "Test Company #{System.unique_integer([:positive])}",
        contact_email: "contact#{System.unique_integer()}@example.com"
      })

    company
  end

  defp assign_manager(user, company) do
    {:ok, _} = Companies.assign_role(user.id, company.id, "MANAGER")
    user
  end

  defp valid_venue_attrs(overrides \\ %{}) do
    Map.merge(%{name: "Main Stage", address: "123 Event St"}, overrides)
  end

  # ---------------------------------------------------------------------------
  # Venue creation — Requirements 14.1, 14.2
  # ---------------------------------------------------------------------------

  describe "create_venue/3" do
    test "COMPANY_ADMIN can create a venue with required fields" do
      user = create_user()
      company = create_company_for(user)

      assert {:ok, venue} = Venues.create_venue(user, company.id, valid_venue_attrs())

      assert venue.name == "Main Stage"
      assert venue.address == "123 Event St"
      assert venue.company_id == company.id
    end

    test "MANAGER can create a venue" do
      owner = create_user()
      manager = create_user()
      company = create_company_for(owner)
      assign_manager(manager, company)

      assert {:ok, venue} = Venues.create_venue(manager, company.id, valid_venue_attrs())
      assert venue.company_id == company.id
    end

    test "creates venue with all optional fields" do
      user = create_user()
      company = create_company_for(user)

      attrs =
        valid_venue_attrs(%{
          capacity: 500,
          layout_type: "seated",
          latitude: Decimal.new("40.71280000"),
          longitude: Decimal.new("-74.00600000"),
          metadata: %{"parking" => true}
        })

      assert {:ok, venue} = Venues.create_venue(user, company.id, attrs)

      assert venue.capacity == 500
      assert venue.layout_type == "seated"
      assert venue.metadata == %{"parking" => true}
    end

    test "returns error when name is missing" do
      user = create_user()
      company = create_company_for(user)

      assert {:error, changeset} =
               Venues.create_venue(user, company.id, %{address: "123 St"})

      assert errors_on(changeset)[:name]
    end

    test "returns error when address is missing" do
      user = create_user()
      company = create_company_for(user)

      assert {:error, changeset} =
               Venues.create_venue(user, company.id, %{name: "Venue"})

      assert errors_on(changeset)[:address]
    end

    test "returns error for non-positive capacity" do
      user = create_user()
      company = create_company_for(user)

      assert {:error, changeset} =
               Venues.create_venue(user, company.id, valid_venue_attrs(%{capacity: 0}))

      assert errors_on(changeset)[:capacity]
    end

    test "returns error for invalid layout_type" do
      user = create_user()
      company = create_company_for(user)

      assert {:error, changeset} =
               Venues.create_venue(user, company.id, valid_venue_attrs(%{layout_type: "invalid"}))

      assert errors_on(changeset)[:layout_type]
    end

    test "non-member user cannot create venue" do
      owner = create_user()
      outsider = create_user()
      company = create_company_for(owner)

      assert {:error, :unauthorized} =
               Venues.create_venue(outsider, company.id, valid_venue_attrs())
    end
  end

  # ---------------------------------------------------------------------------
  # Venue update — Requirements 14.5
  # ---------------------------------------------------------------------------

  describe "update_venue/3" do
    test "COMPANY_ADMIN can update venue fields" do
      user = create_user()
      company = create_company_for(user)
      {:ok, venue} = Venues.create_venue(user, company.id, valid_venue_attrs())

      assert {:ok, updated} =
               Venues.update_venue(user, venue.id, %{name: "New Name", capacity: 1000})

      assert updated.name == "New Name"
      assert updated.capacity == 1000
    end

    test "MANAGER can update venue" do
      owner = create_user()
      manager = create_user()
      company = create_company_for(owner)
      assign_manager(manager, company)
      {:ok, venue} = Venues.create_venue(owner, company.id, valid_venue_attrs())

      assert {:ok, updated} = Venues.update_venue(manager, venue.id, %{name: "Updated"})
      assert updated.name == "Updated"
    end

    test "non-member cannot update venue" do
      owner = create_user()
      outsider = create_user()
      company = create_company_for(owner)
      {:ok, venue} = Venues.create_venue(owner, company.id, valid_venue_attrs())

      assert {:error, :unauthorized} =
               Venues.update_venue(outsider, venue.id, %{name: "Hacked"})
    end

    test "returns not_found for unknown venue" do
      user = create_user()
      _company = create_company_for(user)

      assert {:error, :not_found} =
               Venues.update_venue(user, Ecto.UUID.generate(), %{name: "Ghost"})
    end

    test "returns error for invalid capacity on update" do
      user = create_user()
      company = create_company_for(user)
      {:ok, venue} = Venues.create_venue(user, company.id, valid_venue_attrs())

      assert {:error, changeset} = Venues.update_venue(user, venue.id, %{capacity: -1})
      assert errors_on(changeset)[:capacity]
    end
  end

  # ---------------------------------------------------------------------------
  # Venue deletion — Requirements 14.5
  # ---------------------------------------------------------------------------

  describe "delete_venue/2" do
    test "COMPANY_ADMIN can delete a venue" do
      user = create_user()
      company = create_company_for(user)
      {:ok, venue} = Venues.create_venue(user, company.id, valid_venue_attrs())

      assert {:ok, _deleted} = Venues.delete_venue(user, venue.id)
      assert Venues.get_venue(venue.id) == nil
    end

    test "MANAGER can delete a venue" do
      owner = create_user()
      manager = create_user()
      company = create_company_for(owner)
      assign_manager(manager, company)
      {:ok, venue} = Venues.create_venue(owner, company.id, valid_venue_attrs())

      assert {:ok, _deleted} = Venues.delete_venue(manager, venue.id)
    end

    test "non-member cannot delete venue" do
      owner = create_user()
      outsider = create_user()
      company = create_company_for(owner)
      {:ok, venue} = Venues.create_venue(owner, company.id, valid_venue_attrs())

      assert {:error, :unauthorized} = Venues.delete_venue(outsider, venue.id)
    end

    test "returns not_found for unknown venue" do
      user = create_user()
      _company = create_company_for(user)

      assert {:error, :not_found} = Venues.delete_venue(user, Ecto.UUID.generate())
    end
  end

  # ---------------------------------------------------------------------------
  # Venue listing and reuse — Requirements 14.6
  # ---------------------------------------------------------------------------

  describe "list_venues/2" do
    test "lists venues for a company ordered by name" do
      user = create_user()
      company = create_company_for(user)

      {:ok, _} = Venues.create_venue(user, company.id, %{name: "Zebra Hall", address: "1 St"})
      {:ok, _} = Venues.create_venue(user, company.id, %{name: "Alpha Arena", address: "2 St"})

      venues = Venues.list_venues(company.id)

      assert length(venues) == 2
      assert hd(venues).name == "Alpha Arena"
    end

    test "does not return venues from other companies" do
      user = create_user()
      company_a = create_company_for(user)
      company_b = create_company_for(user)

      {:ok, _} = Venues.create_venue(user, company_a.id, valid_venue_attrs(%{name: "A Venue"}))
      {:ok, _} = Venues.create_venue(user, company_b.id, valid_venue_attrs(%{name: "B Venue"}))

      venues_a = Venues.list_venues(company_a.id)
      assert length(venues_a) == 1
      assert hd(venues_a).name == "A Venue"
    end

    test "supports pagination via limit and offset" do
      user = create_user()
      company = create_company_for(user)

      for i <- 1..5 do
        {:ok, _} =
          Venues.create_venue(user, company.id, %{name: "Venue #{i}", address: "#{i} St"})
      end

      page1 = Venues.list_venues(company.id, limit: 3, offset: 0)
      page2 = Venues.list_venues(company.id, limit: 3, offset: 3)

      assert length(page1) == 3
      assert length(page2) == 2
    end
  end

  # ---------------------------------------------------------------------------
  # Venue reuse across events — Requirements 14.6
  # ---------------------------------------------------------------------------

  describe "venue reuse" do
    test "a venue can be retrieved by ID after creation" do
      user = create_user()
      company = create_company_for(user)
      {:ok, venue} = Venues.create_venue(user, company.id, valid_venue_attrs())

      fetched = Venues.get_venue(venue.id)
      assert fetched.id == venue.id
      assert fetched.name == venue.name
    end

    test "get_venue returns nil for unknown id" do
      assert Venues.get_venue(Ecto.UUID.generate()) == nil
    end
  end

  # ---------------------------------------------------------------------------
  # Venue schema changeset tests
  # ---------------------------------------------------------------------------

  describe "Venue.creation_changeset/2" do
    test "valid attrs produce a valid changeset" do
      cs =
        Venue.creation_changeset(%Venue{}, %{
          company_id: Ecto.UUID.generate(),
          name: "Hall",
          address: "1 Main St"
        })

      assert cs.valid?
    end

    test "accepts all valid layout types" do
      for layout <- ~w(general_admission seated mixed) do
        cs =
          Venue.creation_changeset(%Venue{}, %{
            company_id: Ecto.UUID.generate(),
            name: "Hall",
            address: "1 St",
            layout_type: layout
          })

        assert cs.valid?, "Expected #{layout} to be valid"
      end
    end

    test "rejects invalid layout type" do
      cs =
        Venue.creation_changeset(%Venue{}, %{
          company_id: Ecto.UUID.generate(),
          name: "Hall",
          address: "1 St",
          layout_type: "vip_only"
        })

      refute cs.valid?
      assert cs.errors[:layout_type]
    end
  end
end
