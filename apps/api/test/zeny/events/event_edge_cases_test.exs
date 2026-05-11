defmodule Zeny.Events.EventEdgeCasesTest do
  use Zeny.DataCase, async: true

  alias Zeny.Accounts
  alias Zeny.Companies
  alias Zeny.Events
  alias Zeny.Repo

  @moduledoc """
  Edge-case tests for the Events context.

  Covers concurrent event publication, invalid venue_id references,
  and category/tag filtering edge cases.

  Requirements: 50.2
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
        name: "Co #{System.unique_integer()}",
        contact_email: "co@co.com"
      })

    company
  end

  defp future(offset_seconds) do
    DateTime.utc_now()
    |> DateTime.add(offset_seconds, :second)
    |> DateTime.truncate(:second)
  end

  defp valid_attrs(extra \\ %{}) do
    Map.merge(
      %{
        title: "Event #{System.unique_integer()}",
        start_date: future(3600),
        end_date: future(7200)
      },
      extra
    )
  end

  defp create_event(user, company, extra \\ %{}) do
    {:ok, event} = Events.create_event(user, company.id, valid_attrs(extra))
    event
  end

  # ---------------------------------------------------------------------------
  # Concurrent event publication
  # ---------------------------------------------------------------------------

  describe "concurrent publish_event/2" do
    test "publishing the same event concurrently is idempotent" do
      user = create_user()
      company = create_company_for(user)
      event = create_event(user, company)

      # Simulate two concurrent publish calls using Task
      tasks =
        for _ <- 1..3 do
          Task.async(fn ->
            # Each task needs its own sandbox connection
            Ecto.Adapters.SQL.Sandbox.allow(Repo, self(), self())
            Events.publish_event(user, event.id)
          end)
        end

      results = Task.await_many(tasks, 5_000)

      # All results should be either {:ok, event} or {:error, :not_found}
      # (not crashes or unexpected errors)
      Enum.each(results, fn result ->
        assert match?({:ok, _}, result) or match?({:error, :not_found}, result)
      end)

      # The event should end up published
      final = Events.get_event(event.id)
      assert final.visibility == "published"
    end

    test "publishing an already-published event succeeds" do
      user = create_user()
      company = create_company_for(user)
      event = create_event(user, company)

      {:ok, _} = Events.publish_event(user, event.id)
      # Second publish should also succeed (idempotent)
      assert {:ok, published} = Events.publish_event(user, event.id)
      assert published.visibility == "published"
    end

    test "archiving an already-archived event succeeds" do
      user = create_user()
      company = create_company_for(user)
      event = create_event(user, company)

      {:ok, _} = Events.publish_event(user, event.id)
      {:ok, _} = Events.archive_event(user, event.id)
      # Second archive should also succeed
      assert {:ok, archived} = Events.archive_event(user, event.id)
      assert archived.visibility == "archived"
    end
  end

  # ---------------------------------------------------------------------------
  # Invalid venue_id
  # ---------------------------------------------------------------------------

  describe "create_event/3 with invalid venue_id" do
    test "returns foreign key error for non-existent venue_id" do
      user = create_user()
      company = create_company_for(user)
      fake_venue_id = Ecto.UUID.generate()

      assert {:error, changeset} =
               Events.create_event(user, company.id, valid_attrs(%{venue_id: fake_venue_id}))

      assert errors_on(changeset)[:venue_id]
    end

    test "creates event successfully when venue_id is nil" do
      user = create_user()
      company = create_company_for(user)

      assert {:ok, event} = Events.create_event(user, company.id, valid_attrs(%{venue_id: nil}))
      assert is_nil(event.venue_id)
    end
  end

  describe "update_event/3 with invalid venue_id" do
    test "returns foreign key error when updating to non-existent venue_id" do
      user = create_user()
      company = create_company_for(user)
      event = create_event(user, company)
      fake_venue_id = Ecto.UUID.generate()

      assert {:error, changeset} =
               Events.update_event(user, event.id, %{venue_id: fake_venue_id})

      assert errors_on(changeset)[:venue_id]
    end
  end

  # ---------------------------------------------------------------------------
  # Category filtering edge cases
  # ---------------------------------------------------------------------------

  describe "list_events/1 category filtering edge cases" do
    test "category filter is case-sensitive" do
      user = create_user()
      company = create_company_for(user)

      _music = create_event(user, company, %{category: "music"})

      # "Music" (capital M) should not match "music"
      results = Events.list_events(company_id: company.id, category: "Music")
      assert results == []
    end

    test "returns all events when category filter is nil" do
      user = create_user()
      company = create_company_for(user)

      _e1 = create_event(user, company, %{category: "music"})
      _e2 = create_event(user, company, %{category: "sports"})
      _e3 = create_event(user, company)

      results = Events.list_events(company_id: company.id, category: nil)
      assert length(results) == 3
    end

    test "returns empty list for category with no matching events" do
      user = create_user()
      company = create_company_for(user)

      _music = create_event(user, company, %{category: "music"})

      results = Events.list_events(company_id: company.id, category: "tech")
      assert results == []
    end

    test "filters by all valid categories" do
      user = create_user()
      company = create_company_for(user)

      valid_categories = ~w(music sports arts food tech comedy film fashion other)

      for category <- valid_categories do
        {:ok, _} = Events.create_event(user, company.id, valid_attrs(%{category: category}))
      end

      for category <- valid_categories do
        results = Events.list_events(company_id: company.id, category: category)
        assert length(results) == 1, "Expected 1 result for category #{category}"
        assert hd(results).category == category
      end
    end
  end

  # ---------------------------------------------------------------------------
  # Tag filtering edge cases
  # ---------------------------------------------------------------------------

  describe "tag-based event creation edge cases" do
    test "creates event with empty tags list" do
      user = create_user()
      company = create_company_for(user)

      assert {:ok, event} = Events.create_event(user, company.id, valid_attrs(%{tags: []}))
      assert event.tags == []
    end

    test "creates event with multiple tags" do
      user = create_user()
      company = create_company_for(user)

      tags = ["outdoor", "festival", "live-music"]

      assert {:ok, event} = Events.create_event(user, company.id, valid_attrs(%{tags: tags}))
      assert event.tags == tags
    end

    test "creates event with nil tags defaults to empty list" do
      user = create_user()
      company = create_company_for(user)

      assert {:ok, event} = Events.create_event(user, company.id, valid_attrs(%{tags: nil}))
      assert event.tags == []
    end

    test "updates event tags" do
      user = create_user()
      company = create_company_for(user)
      event = create_event(user, company, %{tags: ["original"]})

      assert {:ok, updated} = Events.update_event(user, event.id, %{tags: ["new", "tags"]})
      assert updated.tags == ["new", "tags"]
    end

    test "clears event tags on update" do
      user = create_user()
      company = create_company_for(user)
      event = create_event(user, company, %{tags: ["tag1", "tag2"]})

      assert {:ok, updated} = Events.update_event(user, event.id, %{tags: []})
      assert updated.tags == []
    end
  end

  # ---------------------------------------------------------------------------
  # Combined category + date range filtering
  # ---------------------------------------------------------------------------

  describe "list_events/1 combined filters" do
    test "combines category and date range filters" do
      user = create_user()
      company = create_company_for(user)

      music_early =
        create_event(user, company, %{
          category: "music",
          start_date: future(1_000),
          end_date: future(2_000)
        })

      _music_late =
        create_event(user, company, %{
          category: "music",
          start_date: future(10_000),
          end_date: future(20_000)
        })

      _sports_early =
        create_event(user, company, %{
          category: "sports",
          start_date: future(1_000),
          end_date: future(2_000)
        })

      results =
        Events.list_events(
          company_id: company.id,
          category: "music",
          to_date: future(5_000)
        )

      assert length(results) == 1
      assert hd(results).id == music_early.id
    end

    test "combines visibility and category filters" do
      user = create_user()
      company = create_company_for(user)

      draft_music = create_event(user, company, %{category: "music"})

      published_music = create_event(user, company, %{category: "music"})
      {:ok, published_music} = Events.publish_event(user, published_music.id)

      _published_sports = create_event(user, company, %{category: "sports"})
      {:ok, _} = Events.publish_event(user, _published_sports.id)

      results =
        Events.list_events(
          company_id: company.id,
          category: "music",
          visibility: "published"
        )

      ids = Enum.map(results, & &1.id)
      assert published_music.id in ids
      refute draft_music.id in ids
      assert length(results) == 1
    end
  end

  # ---------------------------------------------------------------------------
  # list_public_events/1 edge cases
  # ---------------------------------------------------------------------------

  describe "list_public_events/1 edge cases" do
    test "archived events are excluded from public listing" do
      user = create_user()
      company = create_company_for(user)

      event = create_event(user, company)
      {:ok, _} = Events.publish_event(user, event.id)
      {:ok, _} = Events.archive_event(user, event.id)

      ids = Events.list_public_events(company_id: company.id) |> Enum.map(& &1.id)
      refute event.id in ids
    end

    test "returns events from all companies when no company_id filter" do
      user = create_user()
      company_a = create_company_for(user)
      company_b = create_company_for(user)

      event_a = create_event(user, company_a)
      {:ok, event_a} = Events.publish_event(user, event_a.id)

      event_b = create_event(user, company_b)
      {:ok, event_b} = Events.publish_event(user, event_b.id)

      all_public = Events.list_public_events()
      ids = Enum.map(all_public, & &1.id)

      assert event_a.id in ids
      assert event_b.id in ids
    end
  end
end
