defmodule ZenyWeb.Schema.Types.AuditTypes do
  @moduledoc "GraphQL types for audit log data."

  use Absinthe.Schema.Notation

  @desc "A single immutable audit log entry"
  object :audit_log do
    field :id, non_null(:id)
    field :user_id, :id
    field :action, non_null(:string)
    field :resource_type, non_null(:string)
    field :resource_id, :id
    field :metadata, :json
    field :created_at, non_null(:string)

    @desc "The user who performed the action (nil for system actions)"
    field :user, :audit_log_user do
      resolve fn audit_log, _, _ ->
        case Map.get(audit_log, :user) do
          nil -> {:ok, nil}
          user -> {:ok, user}
        end
      end
    end
  end

  @desc "Minimal user info embedded in audit log entries"
  object :audit_log_user do
    field :id, non_null(:id)
    field :email, non_null(:string)
    field :username, non_null(:string)
  end

  @desc "A page of audit log entries (offset-based pagination)"
  object :audit_log_page do
    field :entries, non_null(list_of(non_null(:audit_log)))
    field :total, non_null(:integer)
    field :has_next_page, non_null(:boolean)
  end
end
