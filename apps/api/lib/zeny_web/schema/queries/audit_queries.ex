defmodule ZenyWeb.Schema.Queries.AuditQueries do
  @moduledoc """
  GraphQL query definitions for audit log access.

  Restricted to SUPERADMIN and SUPPORT roles.

  Requirements: 27.6
  """

  use Absinthe.Schema.Notation

  alias ZenyWeb.Middleware.RequireRole
  alias ZenyWeb.Resolvers.AuditResolver

  object :audit_queries do
    @desc "Returns paginated audit log entries. Requires SUPPORT or SUPERADMIN role."
    field :audit_logs, non_null(:audit_log_page) do
      arg :user_id, :id
      arg :resource_type, :string
      arg :action, :string
      arg :from, :string
      arg :to, :string
      arg :limit, :integer
      arg :offset, :integer

      middleware RequireRole, "SUPPORT"
      resolve &AuditResolver.list_audit_logs/3
    end
  end
end
