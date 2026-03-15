defmodule Zeny.Events.EventListingTest do
  use Zeny.DataCase, async: true

  alias Zeny.Accounts
  alias Zeny.Companies
  alias Zeny.Events

  @moduledoc """
  Unit tests for event listing, filtering, sorting, and pagination.

  Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6
  """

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

  defp create_event(user, company, extra \\ %{}) do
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
    event
  end

  defp publish(user, event) do
    {:ok, published} = Events.publish_event(user, event.id)
    published
  end

  defp archive(user, event) do
    {:ok, archived} = Events.archive_event(user, event.id)
    archived
  end

  # ---------------------------------------------------------------------------
  # Public listing — Requirements 15.1
  # ---------------------------------------------------------------------------

  describe "list_public_events/1" do
    test "returns only published events" do
      user = create_user()
      company = create_company_for(user)

      draft = create_event(user, company)
      published = create_event(user, company) |> then(&publish(user, &1))
      _archived = create_event(user, company) |> then(&publish(user, &1)) |> then(&archive(user, &1))

      ids = Events.list_public_events(company_id: company.id) |> Enum.map(& &1.id)

      assert published.id in ids
      refute draft.id in ids
    end

    test "returns empty list when no published events" do
      user = create_user()
      company = create_company_for(user)
      _draft = create_event(user, company)

      assert Events.list_public_events(company_id: company.id) == []
    end
  end

  # ---------------------------------------------------------------------------
  # Manager listing — Requirements 15.2
  # ---------------------------------------------------------------------------

  describe "list_events/1 for managers" do
    test "returns all events including drafts for company" do
      user = create_user()
      company = create_company_for(user)

      draft = create_event(user, company)
      published = create_event(user, company) |> then(&publish(user, &1))

      ids = Events.list_events(company_id: company.id) |> Enum.map(& &1.id)

      assert draft.id in ids
      assert published.id in ids
    end

    test "does not return events from other companies" do
      user = create_user()
      company_a = create_company_for(user)
      company_b = create_company_for(user)

      event_a = create_event(user, company_a)
      _event_b = create_event(user, company_b)

      ids = Events.list_events(company_id: company_a.id) |> Enum.map(& &1.id)

      assert event_a.id in ids
      assert length(ids) == 1
    end
  end

  # ---------------------------------------------------------------------------
  # Filtering — Requirements 15.3
  # ---------------------------------------------------------------------------

  describe "list_events/1 with category filter" do
    test "filters by category" do
      user = create_user()
      company = create_company_for(user)

      music = create_event(user, company, %{category: "music"})
      _sports = create_event(user, company, %{category: "sports"})

      ids = Events.list_events(company_id: company.id, category: "music") |> Enum.map(& &1.id)

      assert music.id in ids
      assert length(ids) == 1
    end
  end

  describe "list_events/1 with visibility filter" do
    test "filters by visibility" do
      user = create_user()
      company = create_company_for(user)

      draft = create_event(user, company)
      published = create_event(user, company) |> then(&publish(user, &1))

      draft_ids =
        Events.list_events(company_id: company.id, visibility: "draft") |> Enum.map(& &1.id)

      pub_ids =
        Events.list_events(company_id: company.id, visibility: "published") |> Enum.map(& &1.id)

      assert draft.id in draft_ids
      refute published.id in draft_ids
      assert published.id in pub_ids
      refute draft.id in pub_ids
    end
  end

  describe "list_events/1 with date range filter" do
    test "filters by from_date" do
      user = create_user()
      company = create_company_for(user)

      early = create_event(user, company, %{start_date: future(1000), end_date: future(2000)})
      late = create_event(user, company, %{start_date: future(10_000), end_date: future(20_000)})

      cutoff = future(5000)
      ids = Events.list_events(company_id: company.id, from_date: cutoff) |> Enum.map(& &1.id)

      assert late.id in ids
      refute early.id in ids
    end

    test "filters by to_date" do
      user = create_user()
      company = create_company_for(user)

      early = create_event(user, company, %{start_date: future(1000), end_date: future(2000)})
      late = create_event(user, company, %{start_date: future(10_000), end_date: future(20_000)})

      cutoff = future(5000)
      ids = Events.list_events(company_id: company.id, to_date: cutoff) |> Enum.map(& &1.id)

      assert early.id in ids
      refute late.id in ids
    end
  end

  # ---------------------------------------------------------------------------
  # Sorting — Requirements 15.4
  # ---------------------------------------------------------------------------

  describe "list_events/1 sorting" do
    test "defaults to start_date ascending" do
      user = create_user()
      company = create_company_for(user)

      e1 = create_event(user, company, %{start_date: future(1000), end_date: future(2000)})
      e2 = create_event(user, company, %{start_date: future(5000), end_date: future(6000)})
      e3 = create_event(user, company, %{start_date: future(3000), end_date: future(4000)})

      ids = Events.list_events(company_id: company.id) |> Enum.map(& &1.id)

      assert ids == [e1.id, e3.id, e2.id]
    end

    test "supports start_date descending sort" do
      user = create_user()
      company = create_company_for(user)

      e1 = create_event(user, company, %{start_date: future(1000), end_date: future(2000)})
      e2 = create_event(user, company, %{start_date: future(5000), end_date: future(6000)})

      ids =
        Events.list_events(company_id: company.id, sort: :start_date_desc) |> Enum.map(& &1.id)

      assert ids == [e2.id, e1.id]
    end
  end

  # ---------------------------------------------------------------------------
  # Pagination — Requirements 15.5, 15.6
  # ---------------------------------------------------------------------------

  describe "list_events/1 pagination" do
    test "respects limit" do
      user = create_user()
      company = create_company_for(user)

      for _ <- 1..5, do: create_event(user, company)

      results = Events.list_events(company_id: company.id, limit: 3)
      assert length(results) == 3
    end

    test "respects offset" do
      user = create_user()
      company = create_company_for(user)

      for _ <- 1..5, do: create_event(user, company)

      all = Events.list_events(company_id: company.id)
      paged = Events.list_events(company_id: company.id, offset: 2)

      assert length(paged) == 3
      assert Enum.map(paged, & &1.id) == all |> Enum.drop(2) |> Enum.map(& &1.id)
    end

    test "returns empty list when offset exceeds total" do
      user = create_user()
      company = create_company_for(user)
      create_event(user, company)

      assert Events.list_events(company_id: company.id, offset: 100) == []
    end
  end
end
