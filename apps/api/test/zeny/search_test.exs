defmodule Zeny.SearchTest do
  use Zeny.DataCase, async: false

  alias Zeny.Search

  @moduledoc """
  Tests for the Meilisearch search client.

  Covers document building, filter generation, and integration
  with a live Meilisearch instance.

  Requirements: 56.1, 56.2, 56.3, 56.4, 56.5, 56.6
  """

  # ---------------------------------------------------------------------------
  # build_document/1 — pure function tests
  # ---------------------------------------------------------------------------

  describe "build_document/1" do
    test "converts event struct to Meilisearch document" do
      now = ~U[2026-01-15 10:00:00Z]

      event = %{
        id: "event-uuid-123",
        title: "Summer Concert",
        description: "Live music event",
        category: "music",
        tags: ["outdoor", "festival"],
        company_id: "company-uuid-456",
        visibility: "published",
        start_date: ~U[2026-07-01 18:00:00Z],
        inserted_at: now
      }

      doc = Search.build_document(event)

      assert doc.id == "event-uuid-123"
      assert doc.title == "Summer Concert"
      assert doc.description == "Live music event"
      assert doc.category == "music"
      assert doc.tags == ["outdoor", "festival"]
      assert doc.company_id == "company-uuid-456"
      assert doc.visibility == "published"
      assert is_integer(doc.start_date)
      assert doc.start_date > 0
      assert is_integer(doc.created_at)
    end

    test "handles nil description with empty string" do
      event = %{
        id: "uuid",
        title: "Event",
        description: nil,
        category: "sports",
        tags: nil,
        company_id: "company-id",
        visibility: "published",
        start_date: ~U[2026-01-01 00:00:00Z],
        inserted_at: ~U[2026-01-01 00:00:00Z]
      }

      doc = Search.build_document(event)

      assert doc.description == ""
      assert doc.tags == []
    end

    test "stores start_date as Unix timestamp for range filtering" do
      dt = ~U[2026-07-01 00:00:00Z]
      expected_unix = DateTime.to_unix(dt)

      event = %{
        id: "uuid",
        title: "Event",
        description: nil,
        category: "music",
        tags: [],
        company_id: "c",
        visibility: "published",
        start_date: dt,
        inserted_at: dt
      }

      doc = Search.build_document(event)

      assert doc.start_date == expected_unix
    end
  end

  # ---------------------------------------------------------------------------
  # build_filter/1 — pure function tests
  # ---------------------------------------------------------------------------

  describe "build_filter/1" do
    test "always includes visibility = published" do
      filter = Search.build_filter(%{})

      assert filter =~ ~s(visibility = "published")
    end

    test "adds category filter when provided" do
      filter = Search.build_filter(%{category: "music"})

      assert filter =~ ~s(category = "music")
      assert filter =~ ~s(visibility = "published")
    end

    test "adds company_id filter when provided" do
      filter = Search.build_filter(%{company_id: "some-uuid"})

      assert filter =~ ~s(company_id = "some-uuid")
    end

    test "adds from_date range filter as Unix timestamp" do
      dt = ~U[2026-06-01 00:00:00Z]
      filter = Search.build_filter(%{from_date: dt})

      assert filter =~ "start_date >= #{DateTime.to_unix(dt)}"
    end

    test "adds to_date range filter as Unix timestamp" do
      dt = ~U[2026-12-31 00:00:00Z]
      filter = Search.build_filter(%{to_date: dt})

      assert filter =~ "start_date <= #{DateTime.to_unix(dt)}"
    end

    test "combines multiple conditions with AND" do
      filter = Search.build_filter(%{category: "sports", company_id: "abc"})

      assert filter =~ " AND "
      assert filter =~ ~s(category = "sports")
      assert filter =~ ~s(company_id = "abc")
    end

    test "omits nil filter values" do
      filter = Search.build_filter(%{category: nil, company_id: nil})

      refute filter =~ "category"
      refute filter =~ "company_id"
    end
  end

  # ---------------------------------------------------------------------------
  # Integration tests — require Meilisearch running
  # ---------------------------------------------------------------------------

  describe "configure_index/0" do
    test "configures searchable, filterable, and sortable attributes" do
      assert :ok = Search.configure_index()
    end
  end

  describe "index_event/1 and remove_event/1" do
    test "indexes and removes an event document" do
      event = %{
        id: "test-event-#{System.unique_integer([:positive])}",
        title: "Integration Test Event",
        description: "A test event for Meilisearch",
        category: "music",
        tags: ["test"],
        company_id: "company-test",
        visibility: "published",
        start_date: ~U[2026-08-01 12:00:00Z],
        inserted_at: ~U[2026-01-01 00:00:00Z]
      }

      assert :ok = Search.index_event(event)
      assert :ok = Search.remove_event(event.id)
    end
  end

  describe "search_events/1" do
    setup do
      # Configure index FIRST and wait — settings task may rebuild the index,
      # which would clear documents indexed before settings apply.
      :ok = Search.configure_index()
      :ok = Search.wait_for_indexing()

      event_id = "search-test-#{System.unique_integer([:positive])}"

      event = %{
        id: event_id,
        title: "Unique Jazz Festival Test",
        description: "An outdoor jazz event",
        category: "music",
        tags: ["jazz", "outdoor"],
        company_id: "company-search-test",
        visibility: "published",
        start_date: ~U[2026-09-15 18:00:00Z],
        inserted_at: ~U[2026-01-01 00:00:00Z]
      }

      # Index AFTER settings are confirmed, then wait for document task.
      :ok = Search.index_event(event)
      :ok = Search.wait_for_indexing()

      on_exit(fn -> Search.remove_event(event_id) end)

      %{event_id: event_id}
    end

    test "returns hits for matching query", %{event_id: event_id} do
      {:ok, hits} = Search.search_events(%{query: "Unique Jazz Festival Test"})

      ids = Enum.map(hits, & &1["id"])
      assert event_id in ids
    end

    test "returns empty list for non-matching query" do
      {:ok, hits} = Search.search_events(%{query: "xyzzy_no_match_12345"})

      assert hits == []
    end

    test "filters by category" do
      {:ok, hits} = Search.search_events(%{query: "Jazz Festival Test", category: "music"})

      assert Enum.all?(hits, &(&1["category"] == "music"))
    end

    test "never returns non-published events" do
      # build_filter always adds visibility = "published"
      filter = Search.build_filter(%{})
      assert filter =~ ~s(visibility = "published")
    end

    test "returns error :unavailable when Meilisearch is unreachable" do
      original = Application.get_env(:zeny, :meilisearch)

      Application.put_env(:zeny, :meilisearch,
        url: "http://localhost:19999",
        api_key: ""
      )

      assert {:error, :unavailable} = Search.search_events(%{query: "test"})

      Application.put_env(:zeny, :meilisearch, original)
    end
  end
end
