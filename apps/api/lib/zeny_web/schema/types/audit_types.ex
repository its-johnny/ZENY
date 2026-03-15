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
  end

  @desc "Paginated list of audit log entries"
  object :audit_log_page do
    field :entries, non_null(list_of(non_null(:audit_log)))
    field :total, non_null(:integer)
  end
end
