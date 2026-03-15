defmodule Zeny.Events.EventTest do
  use Zeny.DataCase, async: true

  alias Zeny.Accounts
  alias Zeny.Companies
  alias Zeny.Events
  alias Zeny.Events.Event

  @moduledoc """
  Unit tests for event creation, update, visibility, and authorization.

  Requirements: 12.1, 12.2, 12.4, 13.3, 13.4, 13.5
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
        title: "My Event",
        start_date: future(3600),
        end_date: future(7200)
      },
      extra
    )
  end

  # ---------------------------------------------------------------------------
  # Event creation — Requirements 12.1, 12.2, 12.5
  # ---------------------------------------------------------------------------

  describe "create_event/3" do
    test "creates event with required fields and draft visibility" do
      user = create_user()
      company = create_company_for(user)

      assert {:ok, event} = Events.create_event(user, company.id, valid_attrs())
      assert event.title == "My Event"
      assert event.visibility == "draft"
      assert event.company_id == company.id
    end

    test "creates event with optional fields" do
      user = create_user()
      company = create_company_for(user)

      attrs = valid_attrs(%{description: "Desc", category: "music", tags: ["rock", "live"]})
      assert {:ok, event} = Events.create_event(user, company.id, attrs)
      assert event.description == "Desc"
      assert event.category == "music"
      assert event.tags == ["rock", "live"]
    end

    test "forces visibility to draft even if caller passes published" do
      user = create_user()
      company = create_company_for(user)

      assert {:ok, event} =
               Events.create_event(user, company.id, valid_attrs(%{visibility: "published"}))

      assert event.visibility == "draft"
    end

    test "returns error when title is missing" do
      user = create_user()
      company = create_company_for(user)

      assert {:error, changeset} =
               Events.create_event(user, company.id, %{
                 start_date: future(3600),
                 end_date: future(7200)
               })

      assert errors_on(changeset)[:title]
    end

    test "returns error when start_date is missing" do
      user = create_user()
      company = create_company_for(user)

      assert {:error, changeset} =
               Events.create_event(user, company.id, %{title: "No Start", end_date: future(7200)})

      assert errors_on(changeset)[:start_date]
    end

    test "returns error when end_date is before start_date" do
      user = create_user()
      company = create_company_for(user)

      assert {:error, changeset} =
               Events.create_event(user, company.id, %{
                 title: "Bad Dates",
                 start_date: future(7200),
                 end_date: future(3600)
               })

      assert errors_on(changeset)[:end_date]
    end

    test "returns error when end_date equals start_date" do
      user = create_user()
      company = create_company_for(user)
      same = future(3600)

      assert {:error, changeset} =
               Events.create_event(user, company.id, %{
                 title: "Same Dates",
                 start_date: same,
                 end_date: same
               })

      assert errors_on(changeset)[:end_date]
    end

    test "returns unauthorized for non-member user" do
      owner = create_user()
      outsider = create_user()
      company = create_company_for(owner)

      assert {:error, :unauthorized} = Events.create_event(outsider, company.id, valid_attrs())
    end

    test "MANAGER role can create events" do
      owner = create_user()
      manager = create_user()
      company = create_company_for(owner)
      {:ok, _} = Companies.assign_role(manager.id, company.id, "MANAGER")

      assert {:ok, event} = Events.create_event(manager, company.id, valid_attrs())
      assert event.company_id == company.id
    end
  end

  # ---------------------------------------------------------------------------
  # Event update — Requirements 12.4, 12.6, 12.7
  # ---------------------------------------------------------------------------

  describe "update_event/3" do
    test "MANAGER can update event fields" do
      user = create_user()
      company = create_company_for(user)
      {:ok, event} = Events.create_event(user, company.id, valid_attrs())

      assert {:ok, updated} =
               Events.update_event(user, event.id, %{
                 title: "Updated Title",
                 description: "New desc"
               })

      assert updated.title == "Updated Title"
      assert updated.description == "New desc"
    end

    test "returns not_found for unknown event" do
      user = create_user()
      fake_id = Ecto.UUID.generate()

      assert {:error, :not_found} = Events.update_event(user, fake_id, %{title: "Ghost"})
    end

    test "returns unauthorized for non-member" do
      owner = create_user()
      outsider = create_user()
      company = create_company_for(owner)
      {:ok, event} = Events.create_event(owner, company.id, valid_attrs())

      assert {:error, :unauthorized} =
               Events.update_event(outsider, event.id, %{title: "Hacked"})
    end

    test "returns error for invalid date range on update" do
      user = create_user()
      company = create_company_for(user)
      {:ok, event} = Events.create_event(user, company.id, valid_attrs())

      assert {:error, changeset} =
               Events.update_event(user, event.id, %{
                 start_date: future(7200),
                 end_date: future(3600)
               })

      assert errors_on(changeset)[:end_date]
    end
  end

  # ---------------------------------------------------------------------------
  # Visibility management — Requirements 13.3, 13.4
  # ---------------------------------------------------------------------------

  describe "publish_event/2" do
    test "changes visibility from draft to published" do
      user = create_user()
      company = create_company_for(user)
      {:ok, event} = Events.create_event(user, company.id, valid_attrs())

      assert {:ok, published} = Events.publish_event(user, event.id)
      assert published.visibility == "published"
    end

    test "returns not_found for unknown event" do
      user = create_user()
      assert {:error, :not_found} = Events.publish_event(user, Ecto.UUID.generate())
    end

    test "returns unauthorized for non-member" do
      owner = create_user()
      outsider = create_user()
      company = create_company_for(owner)
      {:ok, event} = Events.create_event(owner, company.id, valid_attrs())

      assert {:error, :unauthorized} = Events.publish_event(outsider, event.id)
    end
  end

  describe "archive_event/2" do
    test "changes visibility to archived" do
      user = create_user()
      company = create_company_for(user)
      {:ok, event} = Events.create_event(user, company.id, valid_attrs())
      {:ok, _} = Events.publish_event(user, event.id)

      assert {:ok, archived} = Events.archive_event(user, event.id)
      assert archived.visibility == "archived"
    end

    test "returns unauthorized for non-member" do
      owner = create_user()
      outsider = create_user()
      company = create_company_for(owner)
      {:ok, event} = Events.create_event(owner, company.id, valid_attrs())

      assert {:error, :unauthorized} = Events.archive_event(outsider, event.id)
    end
  end

  # ---------------------------------------------------------------------------
  # Event deletion — Requirements 13.5
  # ---------------------------------------------------------------------------

  describe "delete_event/2" do
    test "MANAGER can delete an event" do
      user = create_user()
      company = create_company_for(user)
      {:ok, event} = Events.create_event(user, company.id, valid_attrs())

      assert {:ok, _} = Events.delete_event(user, event.id)
      assert Events.get_event(event.id) == nil
    end

    test "returns not_found for unknown event" do
      user = create_user()
      assert {:error, :not_found} = Events.delete_event(user, Ecto.UUID.generate())
    end

    test "returns unauthorized for non-member" do
      owner = create_user()
      outsider = create_user()
      company = create_company_for(owner)
      {:ok, event} = Events.create_event(owner, company.id, valid_attrs())

      assert {:error, :unauthorized} = Events.delete_event(outsider, event.id)
    end
  end

  # ---------------------------------------------------------------------------
  # Event schema changeset tests
  # ---------------------------------------------------------------------------

  describe "Event.creation_changeset/2" do
    test "valid attrs produce a valid changeset" do
      cs =
        Event.creation_changeset(%Event{}, %{
          company_id: Ecto.UUID.generate(),
          title: "Test",
          start_date: future(3600),
          end_date: future(7200)
        })

      assert cs.valid?
    end

    test "invalid category is rejected" do
      cs =
        Event.creation_changeset(%Event{}, %{
          company_id: Ecto.UUID.generate(),
          title: "Test",
          start_date: future(3600),
          end_date: future(7200),
          category: "invalid_category"
        })

      refute cs.valid?
      assert cs.errors[:category]
    end
  end
end
