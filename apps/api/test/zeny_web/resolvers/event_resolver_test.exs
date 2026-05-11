defmodule ZenyWeb.Resolvers.EventResolverTest do
  @moduledoc """
  Unit tests for ZenyWeb.Resolvers.EventResolver.

  Focuses on: auth guards, connection shape, visibility rules (public vs
  authenticated), and error propagation for not_found / unauthorized cases.

  Requirements: 12.1, 12.4, 13.3, 13.4, 13.5, 14.1, 14.5, 14.6, 35.2, 35.3
  """

  use Zeny.DataCase, async: true

  alias Zeny.Accounts
  alias Zeny.Companies
  alias Zeny.Events
  alias Zeny.Venues
  alias ZenyWeb.Resolvers.EventResolver

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp create_user(overrides \\ %{}) do
    n = System.unique_integer([:positive])

    attrs =
      Map.merge(
        %{
          email: "user#{n}@example.com",
          username: "user#{n}",
          password: "Password1"
        },
        overrides
      )

    {:ok, user} = Accounts.register_user(attrs)
    user
  end

  defp create_company_for(user) do
    n = System.unique_integer([:positive])

    {:ok, %{company: company}} =
      Companies.create_company(user.id, %{
        name: "Co#{n}",
        contact_email: "co#{n}@co.com"
      })

    company
  end

  defp future(offset_seconds \\ 3600) do
    DateTime.utc_now()
    |> DateTime.add(offset_seconds, :second)
    |> DateTime.truncate(:second)
  end

  defp create_event(user, company, overrides \\ %{}) do
    attrs =
      Map.merge(
        %{title: "Event #{System.unique_integer([:positive])}", start_date: future(3600), end_date: future(7200)},
        overrides
      )

    {:ok, event} = Events.create_event(user, company.id, attrs)
    event
  end

  defp auth_ctx(user), do: %{context: %{current_user: user}}

  # ---------------------------------------------------------------------------
  # get_event/3
  # ---------------------------------------------------------------------------

  describe "get_event/3" do
    test "returns event for an existing id" do
      user = create_user()
      company = create_company_for(user)
      event = create_event(user, company)

      assert {:ok, result} = EventResolver.get_event(nil, %{id: event.id}, %{})
      assert result.id == event.id
      assert result.title == event.title
    end

    test "returns not_found for a non-existent id" do
      assert {:error, "not_found"} =
               EventResolver.get_event(nil, %{id: Ecto.UUID.generate()}, %{})
    end
  end

  # ---------------------------------------------------------------------------
  # list_events/3
  # ---------------------------------------------------------------------------

  describe "list_events/3" do
    test "returns connection shape with edges and page_info" do
      assert {:ok, result} = EventResolver.list_events(nil, %{}, %{})
      assert Map.has_key?(result, :edges)
      assert Map.has_key?(result, :page_info)
      assert is_list(result.edges)
    end

    test "public context only sees published events" do
      user = create_user()
      company = create_company_for(user)
      draft = create_event(user, company, %{title: "Draft Only"})
      to_publish = create_event(user, company, %{title: "Will Publish"})
      {:ok, _} = Events.publish_event(user, to_publish.id)

      assert {:ok, result} = EventResolver.list_events(nil, %{}, %{})
      visible_ids = Enum.map(result.edges, & &1.node.id)

      assert to_publish.id in visible_ids
      refute draft.id in visible_ids
    end

    test "authenticated manager sees draft events" do
      user = create_user()
      company = create_company_for(user)
      draft = create_event(user, company, %{title: "My Draft"})

      assert {:ok, result} = EventResolver.list_events(nil, %{}, auth_ctx(user))
      visible_ids = Enum.map(result.edges, & &1.node.id)
      assert draft.id in visible_ids
    end

    test "page_info has_next_page is false when all results fit" do
      assert {:ok, %{page_info: page_info}} =
               EventResolver.list_events(nil, %{first: 1000}, %{})

      assert page_info.has_next_page == false
    end
  end

  # ---------------------------------------------------------------------------
  # create_event/3
  # ---------------------------------------------------------------------------

  describe "create_event/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               EventResolver.create_event(
                 nil,
                 %{company_id: Ecto.UUID.generate(), input: %{title: "T"}},
                 %{}
               )
    end

    test "creates a draft event for an authorized user" do
      user = create_user()
      company = create_company_for(user)

      args = %{
        company_id: company.id,
        input: %{title: "New Event", start_date: future(3600), end_date: future(7200)}
      }

      assert {:ok, event} = EventResolver.create_event(nil, args, auth_ctx(user))
      assert event.title == "New Event"
      assert event.visibility == "draft"
    end

    test "returns unauthorized when user has no role in the company" do
      owner = create_user()
      company = create_company_for(owner)
      outsider = create_user()

      args = %{
        company_id: company.id,
        input: %{title: "Sneaky", start_date: future(3600), end_date: future(7200)}
      }

      assert {:error, "unauthorized"} =
               EventResolver.create_event(nil, args, auth_ctx(outsider))
    end
  end

  # ---------------------------------------------------------------------------
  # update_event/3
  # ---------------------------------------------------------------------------

  describe "update_event/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               EventResolver.update_event(
                 nil,
                 %{event_id: Ecto.UUID.generate(), input: %{title: "X"}},
                 %{}
               )
    end

    test "returns not_found for a non-existent event id" do
      user = create_user()

      assert {:error, "not_found"} =
               EventResolver.update_event(
                 nil,
                 %{event_id: Ecto.UUID.generate(), input: %{title: "X"}},
                 auth_ctx(user)
               )
    end

    test "updates event title when authorized" do
      user = create_user()
      company = create_company_for(user)
      event = create_event(user, company)

      assert {:ok, updated} =
               EventResolver.update_event(
                 nil,
                 %{event_id: event.id, input: %{title: "Updated Title"}},
                 auth_ctx(user)
               )

      assert updated.title == "Updated Title"
    end
  end

  # ---------------------------------------------------------------------------
  # publish_event/3
  # ---------------------------------------------------------------------------

  describe "publish_event/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               EventResolver.publish_event(nil, %{event_id: Ecto.UUID.generate()}, %{})
    end

    test "publishes a draft event and returns it with published visibility" do
      user = create_user()
      company = create_company_for(user)
      event = create_event(user, company)

      assert {:ok, result} =
               EventResolver.publish_event(nil, %{event_id: event.id}, auth_ctx(user))

      assert result.visibility == "published"
    end

    test "returns not_found for a non-existent event" do
      user = create_user()

      assert {:error, "not_found"} =
               EventResolver.publish_event(nil, %{event_id: Ecto.UUID.generate()}, auth_ctx(user))
    end
  end

  # ---------------------------------------------------------------------------
  # archive_event/3
  # ---------------------------------------------------------------------------

  describe "archive_event/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               EventResolver.archive_event(nil, %{event_id: Ecto.UUID.generate()}, %{})
    end

    test "archives a published event and returns it with archived visibility" do
      user = create_user()
      company = create_company_for(user)
      event = create_event(user, company)
      {:ok, event} = Events.publish_event(user, event.id)

      assert {:ok, result} =
               EventResolver.archive_event(nil, %{event_id: event.id}, auth_ctx(user))

      assert result.visibility == "archived"
    end
  end

  # ---------------------------------------------------------------------------
  # delete_event/3
  # ---------------------------------------------------------------------------

  describe "delete_event/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               EventResolver.delete_event(nil, %{event_id: Ecto.UUID.generate()}, %{})
    end

    test "deletes an event and returns true" do
      user = create_user()
      company = create_company_for(user)
      event = create_event(user, company)

      assert {:ok, true} =
               EventResolver.delete_event(nil, %{event_id: event.id}, auth_ctx(user))
    end

    test "returns not_found for a non-existent event" do
      user = create_user()

      assert {:error, "not_found"} =
               EventResolver.delete_event(nil, %{event_id: Ecto.UUID.generate()}, auth_ctx(user))
    end
  end

  # ---------------------------------------------------------------------------
  # list_my_company_events/3
  # ---------------------------------------------------------------------------

  describe "list_my_company_events/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               EventResolver.list_my_company_events(nil, %{}, %{})
    end

    test "returns empty connection when user has no companies" do
      user = create_user()

      assert {:ok, result} =
               EventResolver.list_my_company_events(nil, %{}, auth_ctx(user))

      assert result.edges == []
      assert result.page_info.has_next_page == false
    end

    test "returns all visibility states for the user's company events" do
      user = create_user()
      company = create_company_for(user)
      draft = create_event(user, company, %{title: "Draft Event"})
      published_event = create_event(user, company, %{title: "Published Event"})
      {:ok, published_event} = Events.publish_event(user, published_event.id)
      archived_event = create_event(user, company, %{title: "Archived Event"})
      {:ok, archived_event} = Events.publish_event(user, archived_event.id)
      {:ok, archived_event} = Events.archive_event(user, archived_event.id)

      assert {:ok, result} =
               EventResolver.list_my_company_events(nil, %{}, auth_ctx(user))

      visible_ids = Enum.map(result.edges, & &1.node.id)
      assert draft.id in visible_ids
      assert published_event.id in visible_ids
      assert archived_event.id in visible_ids
    end

    test "does not return events from other companies" do
      user = create_user()
      company = create_company_for(user)
      _my_event = create_event(user, company)

      other_user = create_user()
      other_company = create_company_for(other_user)
      other_event = create_event(other_user, other_company)

      assert {:ok, result} =
               EventResolver.list_my_company_events(nil, %{}, auth_ctx(user))

      visible_ids = Enum.map(result.edges, & &1.node.id)
      refute other_event.id in visible_ids
    end

    test "returns connection shape with edges and page_info" do
      user = create_user()
      company = create_company_for(user)
      _event = create_event(user, company)

      assert {:ok, result} =
               EventResolver.list_my_company_events(nil, %{first: 10}, auth_ctx(user))

      assert Map.has_key?(result, :edges)
      assert Map.has_key?(result, :page_info)
      assert length(result.edges) >= 1
    end

    test "respects visibility filter when provided" do
      user = create_user()
      company = create_company_for(user)
      draft = create_event(user, company, %{title: "Draft Only"})
      to_publish = create_event(user, company, %{title: "Published Only"})
      {:ok, to_publish} = Events.publish_event(user, to_publish.id)

      assert {:ok, result} =
               EventResolver.list_my_company_events(
                 nil,
                 %{filter: %{visibility: :published}},
                 auth_ctx(user)
               )

      visible_ids = Enum.map(result.edges, & &1.node.id)
      assert to_publish.id in visible_ids
      refute draft.id in visible_ids
    end
  end

  # ---------------------------------------------------------------------------
  # get_venue/3
  # ---------------------------------------------------------------------------

  describe "get_venue/3" do
    test "returns venue for an existing id" do
      user = create_user()
      company = create_company_for(user)
      {:ok, venue} = Venues.create_venue(user, company.id, %{name: "Main Stage", address: "123 Test St"})

      assert {:ok, result} = EventResolver.get_venue(nil, %{id: venue.id}, %{})
      assert result.id == venue.id
      assert result.name == "Main Stage"
    end

    test "returns not_found for a non-existent id" do
      assert {:error, "not_found"} =
               EventResolver.get_venue(nil, %{id: Ecto.UUID.generate()}, %{})
    end
  end

  # ---------------------------------------------------------------------------
  # create_venue/3
  # ---------------------------------------------------------------------------

  describe "create_venue/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               EventResolver.create_venue(
                 nil,
                 %{company_id: Ecto.UUID.generate(), input: %{name: "V"}},
                 %{}
               )
    end

    test "creates a venue when authorized" do
      user = create_user()
      company = create_company_for(user)

      assert {:ok, venue} =
               EventResolver.create_venue(
                 nil,
                 %{company_id: company.id, input: %{name: "The Arena", address: "1 Arena Blvd"}},
                 auth_ctx(user)
               )

      assert venue.name == "The Arena"
      assert venue.company_id == company.id
    end

    test "returns unauthorized when user has no role in the company" do
      owner = create_user()
      company = create_company_for(owner)
      outsider = create_user()

      assert {:error, "unauthorized"} =
               EventResolver.create_venue(
                 nil,
                 %{company_id: company.id, input: %{name: "Sneaky Venue"}},
                 auth_ctx(outsider)
               )
    end
  end

  # ---------------------------------------------------------------------------
  # list_venues/3
  # ---------------------------------------------------------------------------

  describe "list_venues/3" do
    test "returns connection shape with edges and page_info" do
      user = create_user()
      company = create_company_for(user)
      {:ok, _venue} = Venues.create_venue(user, company.id, %{name: "Stage A", address: "10 Stage Rd"})

      assert {:ok, result} =
               EventResolver.list_venues(nil, %{company_id: company.id, first: 10}, %{})

      assert Map.has_key?(result, :edges)
      assert Map.has_key?(result, :page_info)
      assert length(result.edges) == 1
      assert hd(result.edges).node.name == "Stage A"
    end
  end
end
