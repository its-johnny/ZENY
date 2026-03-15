defmodule Zeny.AuditTest do
  use Zeny.DataCase, async: true

  alias Zeny.Audit
  alias Zeny.Audit.Log
  alias Zeny.Repo

  @moduledoc """
  Unit tests for the Zeny.Audit context module.

  Requirements: 27.2, 27.3, 27.5, 27.6
  """

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp insert_log(attrs \\ %{}) do
    {:ok, log} =
      Audit.log(
        Map.get(attrs, :user_id),
        Map.get(attrs, :action, "test_action"),
        Map.get(attrs, :resource_type, "user"),
        Map.get(attrs, :resource_id),
        Map.get(attrs, :metadata, %{})
      )

    log
  end

  # ---------------------------------------------------------------------------
  # Log creation (Requirements 27.1, 27.2)
  # ---------------------------------------------------------------------------

  describe "log/5" do
    test "creates an audit log entry with required fields" do
      {:ok, log} = Audit.log(nil, "user_registered", "user")

      assert log.id != nil
      assert log.action == "user_registered"
      assert log.resource_type == "user"
      assert log.created_at != nil
      assert log.user_id == nil
      assert log.resource_id == nil
    end

    test "creates an audit log entry with all fields" do
      {:ok, user} =
        Zeny.Accounts.register_user(%{
          email: "allfields_#{System.unique_integer()}@example.com",
          username: "allfields#{System.unique_integer([:positive])}",
          password: "Password1"
        })

      resource_id = Ecto.UUID.generate()
      metadata = %{"ip" => "127.0.0.1"}

      {:ok, log} = Audit.log(user.id, "user_logged_in", "user", resource_id, metadata)

      assert log.user_id == user.id
      assert log.action == "user_logged_in"
      assert log.resource_type == "user"
      assert log.resource_id == resource_id
      assert log.metadata == metadata
    end

    test "strips sensitive keys from metadata" do
      {:ok, log} =
        Audit.log(nil, "test", "user", nil, %{
          "password" => "secret",
          "token" => "abc",
          "secret" => "xyz",
          "otp" => "123456",
          "safe" => "value"
        })

      refute Map.has_key?(log.metadata, "password")
      refute Map.has_key?(log.metadata, "token")
      refute Map.has_key?(log.metadata, "secret")
      refute Map.has_key?(log.metadata, "otp")
      assert log.metadata["safe"] == "value"
    end

    test "returns error for missing required fields" do
      assert {:error, changeset} = Audit.log(nil, nil, "user")
      assert errors_on(changeset)[:action]
    end

    test "persists the log entry to the database" do
      {:ok, log} = Audit.log(nil, "company_created", "company")
      fetched = Repo.get(Log, log.id)
      assert fetched != nil
      assert fetched.action == "company_created"
    end
  end

  # ---------------------------------------------------------------------------
  # Query with filters (Requirement 27.6)
  # ---------------------------------------------------------------------------

  describe "query_logs/1" do
    setup do
      {:ok, user_a} =
        Zeny.Accounts.register_user(%{
          email: "ql_a_#{System.unique_integer()}@example.com",
          username: "qla#{System.unique_integer([:positive])}",
          password: "Password1"
        })

      {:ok, user_b} =
        Zeny.Accounts.register_user(%{
          email: "ql_b_#{System.unique_integer()}@example.com",
          username: "qlb#{System.unique_integer([:positive])}",
          password: "Password1"
        })

      log1 = insert_log(%{user_id: user_a.id, action: "user_registered", resource_type: "user"})
      log2 = insert_log(%{user_id: user_a.id, action: "user_logged_in", resource_type: "user"})
      log3 = insert_log(%{user_id: user_b.id, action: "company_created", resource_type: "company"})

      %{user_id_a: user_a.id, user_id_b: user_b.id, log1: log1, log2: log2, log3: log3}
    end

    test "returns all logs when no filters applied", %{log1: l1, log2: l2, log3: l3} do
      logs = Audit.query_logs()
      ids = Enum.map(logs, & &1.id)
      assert l1.id in ids
      assert l2.id in ids
      assert l3.id in ids
    end

    test "filters by user_id", %{user_id_a: user_id_a, log1: l1, log2: l2, log3: l3} do
      logs = Audit.query_logs(%{user_id: user_id_a})
      ids = Enum.map(logs, & &1.id)
      assert l1.id in ids
      assert l2.id in ids
      refute l3.id in ids
    end

    test "filters by resource_type", %{log3: l3} do
      logs = Audit.query_logs(%{resource_type: "company"})
      ids = Enum.map(logs, & &1.id)
      assert l3.id in ids
      assert Enum.all?(logs, &(&1.resource_type == "company"))
    end

    test "filters by action", %{log2: l2} do
      logs = Audit.query_logs(%{action: "user_logged_in"})
      ids = Enum.map(logs, & &1.id)
      assert l2.id in ids
      assert Enum.all?(logs, &(&1.action == "user_logged_in"))
    end

    test "filters by date range" do
      past = DateTime.add(DateTime.utc_now(), -3600, :second) |> DateTime.truncate(:second)
      future = DateTime.add(DateTime.utc_now(), 3600, :second) |> DateTime.truncate(:second)

      logs = Audit.query_logs(%{from: past, to: future})
      assert length(logs) >= 3
    end

    test "respects limit" do
      logs = Audit.query_logs(%{limit: 2})
      assert length(logs) == 2
    end

    test "caps limit at 200" do
      logs = Audit.query_logs(%{limit: 9999})
      assert length(logs) <= 200
    end

    test "returns results ordered by created_at descending" do
      logs = Audit.query_logs()
      timestamps = Enum.map(logs, & &1.created_at)
      assert timestamps == Enum.sort(timestamps, {:desc, DateTime})
    end
  end

  # ---------------------------------------------------------------------------
  # Count (Requirement 27.6)
  # ---------------------------------------------------------------------------

  describe "count_logs/1" do
    setup do
      {:ok, user} =
        Zeny.Accounts.register_user(%{
          email: "cl_#{System.unique_integer()}@example.com",
          username: "cl#{System.unique_integer([:positive])}",
          password: "Password1"
        })

      insert_log(%{user_id: user.id, action: "user_registered", resource_type: "user"})
      insert_log(%{user_id: user.id, action: "user_logged_in", resource_type: "user"})
      insert_log(%{action: "company_created", resource_type: "company"})
      %{user_id: user.id}
    end

    test "counts all logs when no filters", _ do
      count = Audit.count_logs()
      assert count >= 3
    end

    test "counts filtered logs by user_id", %{user_id: user_id} do
      count = Audit.count_logs(%{user_id: user_id})
      # register_user also emits a user_registered audit log, so count >= 2
      assert count >= 2
    end

    test "counts filtered logs by resource_type" do
      count = Audit.count_logs(%{resource_type: "company"})
      assert count >= 1
    end
  end

  # ---------------------------------------------------------------------------
  # Immutability — no update/delete API (Requirement 27.4)
  # ---------------------------------------------------------------------------

  describe "immutability" do
    test "Audit context does not expose an update function" do
      refute function_exported?(Audit, :update_log, 2)
    end

    test "Audit context does not expose a delete function" do
      refute function_exported?(Audit, :delete_log, 1)
    end

    test "log entry persists after creation" do
      {:ok, log} = Audit.log(nil, "test_persist", "user")
      fetched = Repo.get(Log, log.id)
      assert fetched != nil
      assert fetched.action == "test_persist"
    end
  end

  # ---------------------------------------------------------------------------
  # Integration: sensitive operations emit audit logs (Requirement 27.3)
  # ---------------------------------------------------------------------------

  describe "audit log emission from sensitive operations" do
    test "user registration emits an audit log" do
      email = "audit_reg_#{System.unique_integer()}@example.com"
      username = "audituser#{System.unique_integer([:positive])}"

      {:ok, user} =
        Zeny.Accounts.register_user(%{
          email: email,
          username: username,
          password: "Password1"
        })

      logs = Audit.query_logs(%{user_id: user.id, action: "user_registered"})
      assert logs != []
    end

    test "company creation emits an audit log" do
      email = "audit_co_#{System.unique_integer()}@example.com"
      username = "auditco#{System.unique_integer([:positive])}"

      {:ok, user} =
        Zeny.Accounts.register_user(%{
          email: email,
          username: username,
          password: "Password1"
        })

      {:ok, %{company: company}} =
        Zeny.Companies.create_company(user.id, %{
          name: "Audit Test Co",
          contact_email: "co@example.com"
        })

      logs = Audit.query_logs(%{action: "company_created", resource_type: "company"})
      resource_ids = Enum.map(logs, & &1.resource_id)
      assert company.id in resource_ids
    end
  end
end
