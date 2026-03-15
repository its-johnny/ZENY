defmodule Zeny.Audit.AuditPropertyTest do
  use Zeny.DataCase, async: true
  use ExUnitProperties

  alias Zeny.Audit
  alias Zeny.Audit.Log
  alias Zeny.Repo

  @moduledoc """
  Property-based tests for audit log correctness.

  Property 36: Audit logs contain required fields
  Property 37: Audit logs are immutable
  """

  # ---------------------------------------------------------------------------
  # Generators
  # ---------------------------------------------------------------------------

  defp action_gen do
    gen all base <- string(:alphanumeric, min_length: 3, max_length: 30) do
      String.downcase(base)
    end
  end

  defp resource_type_gen do
    member_of(~w(user company event venue session))
  end

  # ---------------------------------------------------------------------------
  # Property 36: Audit logs contain required fields
  # Validates: Requirements 27.2
  # ---------------------------------------------------------------------------

  @tag :property
  property "audit log entries always contain required fields" do
    check all action <- action_gen(),
              resource_type <- resource_type_gen(),
              max_runs: 20 do
      {:ok, log} = Audit.log(nil, action, resource_type)

      assert log.id != nil, "id must be present"
      assert log.action == action, "action must match"
      assert log.resource_type == resource_type, "resource_type must match"
      assert log.created_at != nil, "created_at must be set"
    end
  end

  @tag :property
  property "audit log metadata never contains sensitive keys" do
    check all action <- action_gen(),
              resource_type <- resource_type_gen(),
              max_runs: 10 do
      sensitive_metadata = %{
        "password" => "secret123",
        "token" => "abc.def.ghi",
        "secret" => "topsecret",
        "safe_key" => "safe_value"
      }

      {:ok, log} = Audit.log(nil, action, resource_type, nil, sensitive_metadata)

      refute Map.has_key?(log.metadata, "password"), "password must be stripped"
      refute Map.has_key?(log.metadata, "token"), "token must be stripped"
      refute Map.has_key?(log.metadata, "secret"), "secret must be stripped"
      assert Map.has_key?(log.metadata, "safe_key"), "non-sensitive keys must be preserved"
    end
  end

  # ---------------------------------------------------------------------------
  # Property 37: Audit logs are immutable
  # Validates: Requirements 27.4
  # ---------------------------------------------------------------------------

  @tag :property
  property "audit log entries cannot be updated via the Audit context" do
    check all action <- action_gen(),
              resource_type <- resource_type_gen(),
              max_runs: 10 do
      {:ok, log} = Audit.log(nil, action, resource_type)

      # The Audit context must not expose any update function
      refute function_exported?(Audit, :update_log, 2),
             "Audit context must not expose an update function"

      # Verify the log persists unchanged
      fetched = Repo.get(Log, log.id)
      assert fetched != nil, "audit log must persist after creation"
      assert fetched.action == action
    end
  end

  @tag :property
  property "audit log entries cannot be deleted via the Audit context" do
    check all action <- action_gen(),
              resource_type <- resource_type_gen(),
              max_runs: 10 do
      {:ok, log} = Audit.log(nil, action, resource_type)

      refute function_exported?(Audit, :delete_log, 1),
             "Audit context must not expose a delete function"

      # Verify the log still exists in the DB
      fetched = Repo.get(Log, log.id)
      assert fetched != nil, "audit log must persist after creation"
      assert fetched.action == action
    end
  end
end
