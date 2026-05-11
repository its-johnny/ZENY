defmodule Zeny.SearchIntegrationTest do
  @moduledoc """
  Additional integration tests for Meilisearch search behaviour.

  Covers:
  - Indexing failure handling (Meilisearch unavailable)
  - Search with special characters
  - DB fallback when Meilisearch is down (via Events.search_events/1)

  Requirements: 50.2, 56.7
  """

  use Zeny.DataCase, async: false

  alias Zeny.Accounts
  alias Zeny.Companies
  alias Zeny.Events
  alias Zeny.Search

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp create_user do
    {:ok, user} =
      Accounts.register_user(%{
        email: "user#{System.unique_integer()}@example.com",
        username: "user#{System.unique_integer([:positive])}",
        password: "Password1"
      })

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

  defp create_published_event(user, company, extra \\ %{}) do
    attrs =
      Map.merge(
        %{
          title: "Event #{System.unique_integer()}",
          start_date: future(3600),
          end_date: future(7200)
        },
        extra
      )

    {:ok, event} = Events.create_event(user, company.id, attrs)
    {:ok, published} = Events.publish_event(user, event.id)
    published
  end

  # ---------------------------------------------------------------------------
  # Meilisearch indexing failure handling
  # ---------------------------------------------------------------------------

  describe "Search.index_event/1 — indexing failures" do
    test "returns {:error, reason} when Meilisearch is unreachable" do
      original = Application.get_env(:zeny, :meilisearch)

      Application.put_env(:zeny, :meilisearch,
        url: "http://localhost:19999",
        api_key: ""
      )

      event = %{
        id: Ecto.UUID.generate(),
        title: "Test Event",
        description: "A test",
        category: "music",
        tags: [],
        company_id: Ecto.UUID.generate(),
        visibility: "published",
        start_date: ~U[2026-08-01 12:00:00Z],
        inserted_at: ~U[2026-01-01 00:00:00Z]
      }

      result = Search.index_event(event)
      assert match?({:error, _}, result)

      Application.put_env(:zeny, :meilisearch, original)
    end

    test "returns {:error, reason} when removing event from unavailable Meilisearch" do
      original = Application.get_env(:zeny, :meilisearch)

      Application.put_env(:zeny, :meilisearch,
        url: "http://localhost:19999",
        api_key: ""
      )

      result = Search.remove_event(Ecto.UUID.generate())
      assert match?({:error, _}, result)

      Application.put_env(:zeny, :meilisearch, original)
    end

    test "returns {:error, reason} for bulk_index_events when Meilisearch is unreachable" do
      original = Application.get_env(:zeny, :meilisearch)

      Application.put_env(:zeny, :meilisearch,
        url: "http://localhost:19999",
        api_key: ""
      )

      events = [
        %{
          id: Ecto.UUID.generate(),
          title: "Bulk Event",
          description: nil,
          category: "music",
          tags: [],
          company_id: Ecto.UUID.generate(),
          visibility: "published",
          start_date: ~U[2026-08-01 12:00:00Z],
          inserted_at: ~U[2026-01-01 00:00:00Z]
        }
      ]

      result = Search.bulk_index_events(events)
      assert match?({:error, _}, result)

      Application.put_env(:zeny, :meilisearch, original)
    end

    test "bulk_index_events/1 returns :ok for empty list without hitting Meilisearch" do
      # Should short-circuit without any network call
      assert :ok = Search.bulk_index_events([])
    end
  end

  # ---------------------------------------------------------------------------
  # Search with special characters
  # ---------------------------------------------------------------------------

  describe "Search.build_filter/1 — special characters in filter values" do
    test "handles category with hyphen" do
      filter = Search.build_filter(%{category: "live-music"})
      assert filter =~ ~s(category = "live-music")
    end

    test "handles company_id with UUID format" do
      uuid = "550e8400-e29b-41d4-a716-446655440000"
      filter = Search.build_filter(%{company_id: uuid})
      assert filter =~ ~s(company_id = "#{uuid}")
    end

    test "handles empty string category as a filter" do
      filter = Search.build_filter(%{category: ""})
      # Empty string is still included as a filter value
      assert filter =~ ~s(category = "")
    end
  end

  describe "Search.build_document/1 — special characters in event data" do
    test "handles title with special characters" do
      event = %{
        id: Ecto.UUID.generate(),
        title: "Fiesta & Música: ¡Verano 2026!",
        description: "Evento con caracteres especiales: <>&\"'",
        category: "music",
        tags: ["música", "verano"],
        company_id: Ecto.UUID.generate(),
        visibility: "published",
        start_date: ~U[2026-07-01 18:00:00Z],
        inserted_at: ~U[2026-01-01 00:00:00Z]
      }

      doc = Search.build_document(event)

      assert doc.title == "Fiesta & Música: ¡Verano 2026!"
      assert doc.description == "Evento con caracteres especiales: <>&\"'"
      assert doc.tags == ["música", "verano"]
    end

    test "handles title with unicode characters" do
      event = %{
        id: Ecto.UUID.generate(),
        title: "音楽フェスティバル 2026",
        description: "日本語のイベント",
        category: "music",
        tags: [],
        company_id: Ecto.UUID.generate(),
        visibility: "published",
        start_date: ~U[2026-07-01 18:00:00Z],
        inserted_at: ~U[2026-01-01 00:00:00Z]
      }

      doc = Search.build_document(event)

      assert doc.title == "音楽フェスティバル 2026"
      assert doc.description == "日本語のイベント"
    end

    test "handles title with SQL injection attempt" do
      event = %{
        id: Ecto.UUID.generate(),
        title: "'; DROP TABLE events; --",
        description: nil,
        category: "other",
        tags: [],
        company_id: Ecto.UUID.generate(),
        visibility: "published",
        start_date: ~U[2026-07-01 18:00:00Z],
        inserted_at: ~U[2026-01-01 00:00:00Z]
      }

      doc = Search.build_document(event)

      # Document is built as-is; Meilisearch handles escaping internally
      assert doc.title == "'; DROP TABLE events; --"
      assert doc.description == ""
    end
  end

  describe "Search.search_events/1 — special character queries" do
    test "returns {:error, :unavailable} for special char query when Meilisearch is down" do
      original = Application.get_env(:zeny, :meilisearch)

      Application.put_env(:zeny, :meilisearch,
        url: "http://localhost:19999",
        api_key: ""
      )

      result = Search.search_events(%{query: "música & fiesta"})
      assert result == {:error, :unavailable}

      Application.put_env(:zeny, :meilisearch, original)
    end
  end

  # ---------------------------------------------------------------------------
  # DB fallback when Meilisearch is down (Events.search_events/1)
  # ---------------------------------------------------------------------------

  describe "Events.search_events/1 — DB fallback" do
    test "falls back to DB query when Meilisearch is unavailable" do
      original = Application.get_env(:zeny, :meilisearch)

      Application.put_env(:zeny, :meilisearch,
        url: "http://localhost:19999",
        api_key: ""
      )

      user = create_user()
      company = create_company_for(user)
      _published = create_published_event(user, company, %{category: "music"})

      # Should not raise; falls back to DB
      assert {:ok, results} = Events.search_events(%{query: "Event", company_id: company.id})
      assert is_list(results)
      # All returned events must be published (DB fallback uses list_public_events)
      Enum.each(results, fn e -> assert e.visibility == "published" end)

      Application.put_env(:zeny, :meilisearch, original)
    end

    test "DB fallback respects category filter" do
      original = Application.get_env(:zeny, :meilisearch)

      Application.put_env(:zeny, :meilisearch,
        url: "http://localhost:19999",
        api_key: ""
      )

      user = create_user()
      company = create_company_for(user)
      music = create_published_event(user, company, %{category: "music"})
      _sports = create_published_event(user, company, %{category: "sports"})

      assert {:ok, results} =
               Events.search_events(%{
                 query: "Event",
                 company_id: company.id,
                 category: "music"
               })

      ids = Enum.map(results, & &1.id)
      assert music.id in ids
      Enum.each(results, fn e -> assert e.category == "music" end)

      Application.put_env(:zeny, :meilisearch, original)
    end

    test "DB fallback respects date range filters" do
      original = Application.get_env(:zeny, :meilisearch)

      Application.put_env(:zeny, :meilisearch,
        url: "http://localhost:19999",
        api_key: ""
      )

      user = create_user()
      company = create_company_for(user)

      early =
        create_published_event(user, company, %{
          start_date: future(1_000),
          end_date: future(2_000)
        })

      _late =
        create_published_event(user, company, %{
          start_date: future(10_000),
          end_date: future(20_000)
        })

      assert {:ok, results} =
               Events.search_events(%{
                 query: "Event",
                 company_id: company.id,
                 to_date: future(5_000)
               })

      ids = Enum.map(results, & &1.id)
      assert early.id in ids
      Enum.each(results, fn e ->
        assert DateTime.compare(e.start_date, future(5_000)) in [:lt, :eq]
      end)

      Application.put_env(:zeny, :meilisearch, original)
    end

    test "DB fallback never returns draft events" do
      original = Application.get_env(:zeny, :meilisearch)

      Application.put_env(:zeny, :meilisearch,
        url: "http://localhost:19999",
        api_key: ""
      )

      user = create_user()
      company = create_company_for(user)

      # Create a draft event (not published)
      {:ok, _draft} =
        Events.create_event(user, company.id, %{
          title: "Draft Event",
          start_date: future(3_600),
          end_date: future(7_200)
        })

      assert {:ok, results} =
               Events.search_events(%{query: "Draft", company_id: company.id})

      Enum.each(results, fn e -> assert e.visibility == "published" end)

      Application.put_env(:zeny, :meilisearch, original)
    end

    test "DB fallback respects pagination limit" do
      original = Application.get_env(:zeny, :meilisearch)

      Application.put_env(:zeny, :meilisearch,
        url: "http://localhost:19999",
        api_key: ""
      )

      user = create_user()
      company = create_company_for(user)

      for _ <- 1..5 do
        create_published_event(user, company)
      end

      assert {:ok, results} =
               Events.search_events(%{
                 query: "Event",
                 company_id: company.id,
                 limit: 2
               })

      assert length(results) <= 2

      Application.put_env(:zeny, :meilisearch, original)
    end
  end
end
