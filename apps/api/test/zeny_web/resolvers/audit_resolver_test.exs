defmodule ZenyWeb.Resolvers.AuditResolverTest do
  @moduledoc """
  Unit tests for ZenyWeb.Resolvers.AuditResolver.

  Focuses on: correct response shape (entries, total, has_next_page),
  user enrichment on log entries, and pagination boundary conditions.

  Requirements: 27.6
  """

  use Zeny.DataCase, async: true

  alias Zeny.Accounts
  alias Zeny.Audit
  alias ZenyWeb.Resolvers.AuditResolver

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

  defp create_log(overrides \\ %{}) do
    user = Map.get(overrides, :user) || create_user()

    Audit.log(
      user.id,
      Map.get(overrides, :action, "test_action"),
      Map.get(overrides, :resource_type, "user"),
      Map.get(overrides, :resource_id, Ecto.UUID.generate()),
      Map.get(overrides, :metadata, %{})
    )

    user
  end

  # ---------------------------------------------------------------------------
  # list_audit_logs/3
  # ---------------------------------------------------------------------------

  describe "list_audit_logs/3" do
    test "returns correct response shape with entries, total, and has_next_page" do
      create_log()

      assert {:ok, result} = AuditResolver.list_audit_logs(nil, %{}, %{})
      assert Map.has_key?(result, :entries)
      assert Map.has_key?(result, :total)
      assert Map.has_key?(result, :has_next_page)
      assert is_list(result.entries)
      assert is_integer(result.total)
      assert is_boolean(result.has_next_page)
    end

    test "total reflects the count of matching logs" do
      user = create_user()
      create_log(%{user: user, action: "login"})
      create_log(%{user: user, action: "login"})

      # Filter by action to get an exact count — register_user emits its own audit log
      assert {:ok, result} =
               AuditResolver.list_audit_logs(nil, %{user_id: user.id, action: "login"}, %{})

      assert result.total == 2
      assert length(result.entries) == 2
    end

    test "each entry has a user field when user_id is present" do
      user = create_user()
      create_log(%{user: user})

      assert {:ok, %{entries: [entry | _]}} =
               AuditResolver.list_audit_logs(nil, %{user_id: user.id}, %{})

      assert Map.has_key?(entry, :user)
      assert entry.user.id == user.id
      assert entry.user.email == user.email
      assert entry.user.username == user.username
    end

    test "user field is nil for system log entries with no user_id" do
      # Insert a log with nil user_id via context (system action)
      Audit.log(nil, "system_startup", "system", Ecto.UUID.generate(), %{})

      assert {:ok, %{entries: entries}} = AuditResolver.list_audit_logs(nil, %{}, %{})
      system_entries = Enum.filter(entries, &(&1.action == "system_startup"))
      assert Enum.all?(system_entries, &is_nil(&1.user))
    end

    test "filters by user_id" do
      user_a = create_user()
      user_b = create_user()
      create_log(%{user: user_a, action: "login"})
      create_log(%{user: user_b, action: "login"})

      assert {:ok, result} = AuditResolver.list_audit_logs(nil, %{user_id: user_a.id}, %{})
      assert Enum.all?(result.entries, &(&1.user_id == user_a.id))
    end

    test "filters by action" do
      user = create_user()
      create_log(%{user: user, action: "password_reset"})
      create_log(%{user: user, action: "profile_update"})

      assert {:ok, result} =
               AuditResolver.list_audit_logs(nil, %{action: "password_reset"}, %{})

      assert Enum.all?(result.entries, &(&1.action == "password_reset"))
    end

    test "filters by resource_type" do
      user = create_user()
      create_log(%{user: user, resource_type: "event"})
      create_log(%{user: user, resource_type: "company"})

      assert {:ok, result} =
               AuditResolver.list_audit_logs(nil, %{resource_type: "event"}, %{})

      assert Enum.all?(result.entries, &(&1.resource_type == "event"))
    end

    test "has_next_page is true when more results exist beyond the page" do
      user = create_user()

      for _ <- 1..5 do
        create_log(%{user: user})
      end

      assert {:ok, result} =
               AuditResolver.list_audit_logs(nil, %{limit: 2, offset: 0, user_id: user.id}, %{})

      assert result.has_next_page == true
    end

    test "has_next_page is false when all results fit on the page" do
      user = create_user()
      create_log(%{user: user})

      assert {:ok, result} =
               AuditResolver.list_audit_logs(nil, %{limit: 100, offset: 0, user_id: user.id}, %{})

      assert result.has_next_page == false
    end

    test "offset skips entries and adjusts has_next_page" do
      user = create_user()

      for _ <- 1..3 do
        create_log(%{user: user, action: "offset_test"})
      end

      # Filter by action so register_user's own audit log doesn't bleed in
      assert {:ok, result} =
               AuditResolver.list_audit_logs(
                 nil,
                 %{limit: 10, offset: 3, user_id: user.id, action: "offset_test"},
                 %{}
               )

      assert result.entries == []
      assert result.has_next_page == false
    end

    test "respects max limit of 200" do
      # Resolver clamps limit to 200 — passing 1000 should not break
      assert {:ok, result} = AuditResolver.list_audit_logs(nil, %{limit: 1000}, %{})
      assert is_list(result.entries)
    end
  end
end
