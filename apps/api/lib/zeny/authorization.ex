defmodule Zeny.Authorization do
  @moduledoc """
  Role-Based Access Control (RBAC) for ZENY.

  ## Global role hierarchy (highest to lowest)
    SUPERADMIN > SUPPORT > USER

  ## Company-scoped roles
    COMPANY_ADMIN > MANAGER

  Global roles are stored on the `users.global_role` field.
  Company roles are stored in the `user_company_roles` table.

  Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7
  """

  import Ecto.Query

  alias Zeny.Accounts.User
  alias Zeny.Accounts.UserCompanyRole
  alias Zeny.Repo

  # Global role hierarchy — higher index = higher privilege
  @global_role_hierarchy ~w(USER SUPPORT SUPERADMIN)

  # Company role hierarchy — higher index = higher privilege
  @company_role_hierarchy ~w(MANAGER COMPANY_ADMIN)

  # ---------------------------------------------------------------------------
  # Global role checks
  # ---------------------------------------------------------------------------

  @doc """
  Returns true if the user has at least the given global role.

  Respects the hierarchy: SUPERADMIN > SUPPORT > USER.

  ## Examples

      iex> has_role?(%User{global_role: "SUPERADMIN"}, "SUPPORT")
      true

      iex> has_role?(%User{global_role: "USER"}, "SUPPORT")
      false
  """
  @spec has_role?(User.t(), String.t()) :: boolean()
  def has_role?(%User{global_role: user_role}, required_role) do
    user_idx = Enum.find_index(@global_role_hierarchy, &(&1 == user_role)) || -1
    required_idx = Enum.find_index(@global_role_hierarchy, &(&1 == required_role)) || 999
    user_idx >= required_idx
  end

  # ---------------------------------------------------------------------------
  # Company-scoped permission checks
  # ---------------------------------------------------------------------------

  @doc """
  Returns true if the user has at least the given role within the specified company.

  SUPERADMIN and SUPPORT bypass company role checks — they have implicit access.

  ## Examples

      iex> has_permission?(%User{global_role: "SUPERADMIN"}, company_id, "MANAGER")
      true

      iex> has_permission?(%User{global_role: "USER"}, company_id, "COMPANY_ADMIN")
      false  # unless user has COMPANY_ADMIN in user_company_roles
  """
  @spec has_permission?(User.t(), binary(), String.t()) :: boolean()
  def has_permission?(%User{} = user, company_id, required_role) do
    cond do
      # Global admins bypass company role checks
      has_role?(user, "SUPPORT") ->
        true

      # Check company-scoped role
      true ->
        case get_company_role(user.id, company_id) do
          nil ->
            false

          user_role ->
            user_idx = Enum.find_index(@company_role_hierarchy, &(&1 == user_role)) || -1
            required_idx = Enum.find_index(@company_role_hierarchy, &(&1 == required_role)) || 999
            user_idx >= required_idx
        end
    end
  end

  @doc """
  Returns the user's role string for a given company, or nil if they have none.
  """
  @spec get_company_role(binary(), binary()) :: String.t() | nil
  def get_company_role(user_id, company_id) do
    Repo.one(
      from r in UserCompanyRole,
        where: r.user_id == ^user_id and r.company_id == ^company_id,
        select: r.role
    )
  end

  @doc """
  Returns all company role assignments for a user.
  """
  @spec list_company_roles(binary()) :: [UserCompanyRole.t()]
  def list_company_roles(user_id) do
    Repo.all(from r in UserCompanyRole, where: r.user_id == ^user_id)
  end
end
