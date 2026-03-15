defmodule Zeny.Events.EventPropertyTest do
  use Zeny.DataCase, async: true
  use ExUnitProperties

  alias Zeny.Accounts
  alias Zeny.Companies
  alias Zeny.Events

  @moduledoc """
  Property-based tests for event management.

  Properties:
    22 — Date range validation (Requirements 12.3)
    28 — Draft events are hidden from public (Requirements 13.2)
    29 — Published events are discoverable (Requirements 13.3, 15.1)
    30 — Event visibility transitions (Requirements 13.3, 13.4)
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

  defp create_company_and_user do
    user = create_user()
    {:ok, %{company: company}} = Companies.create_company(user.id, %{name: "Co", contact_email: "co@co.com"})
    {user, company}
  end

  defp future_datetime(offset_seconds) do
    DateTime.utc_now()
    |> DateTime.add(offset_seconds, :second)
    |> DateTime.truncate(:second)
  end

  defp valid_event_attrs(extra \\ %{}) do
    Map.merge(
      %{
        title: "Test Event",
        start_date: future_datetime(3600),
        end_date: future_datetime(7200)
      },
      extra
    )
  end

  # ---------------------------------------------------------------------------
  # Property 22: Date range validation
  # ---------------------------------------------------------------------------

  @tag :property
  property "Property 22: start_date after end_date is rejected" do
    {user, company} = create_company_and_user()

    check all(
            offset <- integer(1..86_400),
            max_runs: 20
          ) do
      start_date = future_datetime(offset * 2)
      end_date = future_datetime(offset)

      result =
        Events.create_event(user, company.id, %{
          title: "Bad Dates",
          start_date: start_date,
          end_date: end_date
        })

      assert {:error, changeset} = result
      assert errors_on(changeset)[:end_date]
    end
  end

  @tag :property
  property "Property 22: valid date range is accepted" do
    {user, company} = create_company_and_user()

    check all(
            gap <- integer(1..86_400),
            max_runs: 20
          ) do
      start_date = future_datetime(gap)
      end_date = future_datetime(gap * 2)

      result =
        Events.create_event(user, company.id, %{
          title: "Good Dates #{System.unique_integer()}",
          start_date: start_date,
          end_date: end_date
        })

      assert {:ok, event} = result
      assert event.visibility == "draft"
    end
  end

  # ---------------------------------------------------------------------------
  # Property 28: Draft events are hidden from public
  # ---------------------------------------------------------------------------

  @tag :property
  property "Property 28: draft events do not appear in public listings" do
    check all(
            n <- integer(1..5),
            max_runs: 10
          ) do
      {user, company} = create_company_and_user()

      for i <- 1..n do
        {:ok, _} =
          Events.create_event(user, company.id, valid_event_attrs(%{title: "Draft #{i}"}))
      end

      public = Events.list_public_events(company_id: company.id)
      assert Enum.all?(public, fn e -> e.visibility == "published" end)
    end
  end

  # ---------------------------------------------------------------------------
  # Property 29: Published events are discoverable
  # ---------------------------------------------------------------------------

  @tag :property
  property "Property 29: published events appear in public listings" do
    check all(
            n <- integer(1..5),
            max_runs: 10
          ) do
      {user, company} = create_company_and_user()

      event_ids =
        for i <- 1..n do
          {:ok, event} =
            Events.create_event(user, company.id, valid_event_attrs(%{title: "Event #{i}"}))

          {:ok, published} = Events.publish_event(user, event.id)
          published.id
        end

      public_ids = Events.list_public_events(company_id: company.id) |> Enum.map(& &1.id)
      assert Enum.all?(event_ids, fn id -> id in public_ids end)
    end
  end

  # ---------------------------------------------------------------------------
  # Property 30: Event visibility transitions
  # ---------------------------------------------------------------------------

  @tag :property
  property "Property 30: draft -> published -> archived transitions are valid" do
    check all(
            _n <- integer(1..3),
            max_runs: 10
          ) do
      {user, company} = create_company_and_user()

      {:ok, event} =
        Events.create_event(user, company.id, valid_event_attrs(%{title: "Transition Event"}))

      assert event.visibility == "draft"

      {:ok, published} = Events.publish_event(user, event.id)
      assert published.visibility == "published"

      {:ok, archived} = Events.archive_event(user, event.id)
      assert archived.visibility == "archived"

      public_ids = Events.list_public_events(company_id: company.id) |> Enum.map(& &1.id)
      refute event.id in public_ids
    end
  end
end
