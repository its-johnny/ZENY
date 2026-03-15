defmodule Zeny.AuthorizationTest do
  use Zeny.DataCase, async: true

  @moduledoc """
  Unit tests for RBAC: role hierarchy, company-scoped permissions, middleware.
  Requirements: 7.3, 7.4, 7.5
  """

  alias Zeny.Accounts.User
  alias Zeny.Accounts.UserCompanyRole
  alias Zeny.Authorization
  alias Zeny.Repo

  import Zeny.AccountsFixtures

  defp user_with_global_role(role) do
    user = user_fixture()
    user |> Ecto.Changeset.change(global_role: role) |> Repo.update!()
  end

  defp insert_company_role(user_id, company_id, role) do
    Repo.insert!(%UserCompanyRole{
      id: Ecto.UUID.generate(),
      user_id: user_id,
      company_id: company_id,
      role: role,
      created_at: DateTime.utc_now() |> DateTime.truncate(:second)
    })
  end

  # ---------------------------------------------------------------------------
  # has_role?/2 — global role hierarchy
  # ---------------------------------------------------------------------------

  describe "has_role?/2" do
    test "USER has USER role" do
      user = %User{global_role: "USER"}
      assert Authorization.has_role?(user, "USER")
    end

    test "USER does not have SUPPORT role" do
      user = %User{global_role: "USER"}
      refute Authorization.has_role?(user, "SUPPORT")
    end

    test "USER does not have SUPERADMIN role" do
      user = %User{global_role: "USER"}
      refute Authorization.has_role?(user, "SUPERADMIN")
    end

    test "SUPPORT has USER and SUPPORT roles" do
      user = %User{global_role: "SUPPORT"}
      assert Authorization.has_role?(user, "USER")
      assert Authorization.has_role?(user, "SUPPORT")
    end

    test "SUPPORT does not have SUPERADMIN role" do
      user = %User{global_role: "SUPPORT"}
      refute Authorization.has_role?(user, "SUPERADMIN")
    end

    test "SUPERADMIN has all roles" do
      user = %User{global_role: "SUPERADMIN"}
      assert Authorization.has_role?(user, "USER")
      assert Authorization.has_role?(user, "SUPPORT")
      assert Authorization.has_role?(user, "SUPERADMIN")
    end

    test "unknown role is denied" do
      user = %User{global_role: "UNKNOWN"}
      refute Authorization.has_role?(user, "USER")
    end
  end

  # ---------------------------------------------------------------------------
  # has_permission?/3 — company-scoped roles
  # ---------------------------------------------------------------------------

  describe "has_permission?/3" do
    test "user with COMPANY_ADMIN satisfies MANAGER requirement" do
      user = user_with_global_role("USER")
      company_id = company_id_fixture()
      insert_company_role(user.id, company_id, "COMPANY_ADMIN")

      assert Authorization.has_permission?(user, company_id, "MANAGER")
    end

    test "user with COMPANY_ADMIN satisfies COMPANY_ADMIN requirement" do
      user = user_with_global_role("USER")
      company_id = company_id_fixture()
      insert_company_role(user.id, company_id, "COMPANY_ADMIN")

      assert Authorization.has_permission?(user, company_id, "COMPANY_ADMIN")
    end

    test "user with MANAGER satisfies MANAGER requirement" do
      user = user_with_global_role("USER")
      company_id = company_id_fixture()
      insert_company_role(user.id, company_id, "MANAGER")

      assert Authorization.has_permission?(user, company_id, "MANAGER")
    end

    test "user with MANAGER does not satisfy COMPANY_ADMIN requirement" do
      user = user_with_global_role("USER")
      company_id = company_id_fixture()
      insert_company_role(user.id, company_id, "MANAGER")

      refute Authorization.has_permission?(user, company_id, "COMPANY_ADMIN")
    end

    test "user with no company role is denied" do
      user = user_with_global_role("USER")
      company_id = company_id_fixture()

      refute Authorization.has_permission?(user, company_id, "MANAGER")
    end

    test "user role in one company does not grant access to another" do
      user = user_with_global_role("USER")
      company_a = company_id_fixture()
      company_b = company_id_fixture()
      insert_company_role(user.id, company_a, "COMPANY_ADMIN")

      refute Authorization.has_permission?(user, company_b, "MANAGER")
    end

    test "SUPPORT bypasses company role check" do
      user = user_with_global_role("SUPPORT")
      company_id = company_id_fixture()
      # No row in user_company_roles
      assert Authorization.has_permission?(user, company_id, "COMPANY_ADMIN")
    end

    test "SUPERADMIN bypasses company role check" do
      user = user_with_global_role("SUPERADMIN")
      company_id = company_id_fixture()
      assert Authorization.has_permission?(user, company_id, "COMPANY_ADMIN")
    end
  end

  # ---------------------------------------------------------------------------
  # Multiple company roles
  # ---------------------------------------------------------------------------

  describe "multiple company roles" do
    test "user can have different roles in different companies" do
      user = user_with_global_role("USER")
      company_a = company_id_fixture()
      company_b = company_id_fixture()

      insert_company_role(user.id, company_a, "COMPANY_ADMIN")
      insert_company_role(user.id, company_b, "MANAGER")

      assert Authorization.has_permission?(user, company_a, "COMPANY_ADMIN")
      assert Authorization.has_permission?(user, company_b, "MANAGER")
      refute Authorization.has_permission?(user, company_b, "COMPANY_ADMIN")
    end

    test "list_company_roles returns all roles for a user" do
      user = user_with_global_role("USER")
      company_a = company_id_fixture()
      company_b = company_id_fixture()

      insert_company_role(user.id, company_a, "COMPANY_ADMIN")
      insert_company_role(user.id, company_b, "MANAGER")

      roles = Authorization.list_company_roles(user.id)
      assert length(roles) == 2
    end
  end

  # ---------------------------------------------------------------------------
  # RequireRole middleware
  # ---------------------------------------------------------------------------

  describe "ZenyWeb.Middleware.RequireRole" do
    defp resolution_with_user(user) do
      %Absinthe.Resolution{
        context: %{current_user: user},
        arguments: %{},
        errors: [],
        state: :unresolved,
        value: nil,
        acc: %{},
        adapter: Absinthe.Adapter.LanguageConventions,
        definition: %Absinthe.Blueprint.Document.Field{name: "test"},
        extensions: %{},
        middleware: [],
        path: [],
        private: %{},
        schema: nil,
        source: nil
      }
    end

    defp resolution_without_user do
      %Absinthe.Resolution{
        context: %{},
        arguments: %{},
        errors: [],
        state: :unresolved,
        value: nil,
        acc: %{},
        adapter: Absinthe.Adapter.LanguageConventions,
        definition: %Absinthe.Blueprint.Document.Field{name: "test"},
        extensions: %{},
        middleware: [],
        path: [],
        private: %{},
        schema: nil,
        source: nil
      }
    end

    test "allows user with sufficient role" do
      user = %User{global_role: "SUPERADMIN"}
      resolution = resolution_with_user(user)
      result = ZenyWeb.Middleware.RequireRole.call(resolution, "SUPPORT")
      assert result.state == :unresolved
      assert result.errors == []
    end

    test "halts user with insufficient role" do
      user = %User{global_role: "USER"}
      resolution = resolution_with_user(user)
      result = ZenyWeb.Middleware.RequireRole.call(resolution, "SUPPORT")
      assert result.state == :resolved
      assert result.errors != []
    end

    test "halts unauthenticated request" do
      resolution = resolution_without_user()
      result = ZenyWeb.Middleware.RequireRole.call(resolution, "USER")
      assert result.state == :resolved
      assert result.errors != []
    end
  end
end
