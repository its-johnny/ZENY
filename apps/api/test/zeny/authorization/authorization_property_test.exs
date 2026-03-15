defmodule Zeny.AuthorizationPropertyTest do
  use Zeny.DataCase, async: true
  use ExUnitProperties

  @moduledoc """
  Property 10: Authorization checks are enforced.
  Validates: Requirements 7.6, 7.7
  """

  alias Zeny.Authorization

  import Zeny.AccountsFixtures

  @global_roles ~w(USER SUPPORT SUPERADMIN)
  @company_roles ~w(MANAGER COMPANY_ADMIN)

  defp user_with_role(role) do
    %Zeny.Accounts.User{
      id: Ecto.UUID.generate(),
      global_role: role,
      email: "test@example.com",
      username: "testuser",
      password_hash: "hash"
    }
  end

  # ---------------------------------------------------------------------------
  # Property 10a: Global role hierarchy is strictly ordered
  # ---------------------------------------------------------------------------

  @tag :property
  property "SUPERADMIN has all global roles" do
    check all required <- member_of(@global_roles) do
      user = user_with_role("SUPERADMIN")
      assert Authorization.has_role?(user, required)
    end
  end

  @tag :property
  property "USER is denied roles above USER" do
    check all required <- member_of(["SUPPORT", "SUPERADMIN"]) do
      user = user_with_role("USER")
      refute Authorization.has_role?(user, required)
    end
  end

  @tag :property
  property "SUPPORT is denied SUPERADMIN but has USER and SUPPORT" do
    check all required <- member_of(["USER", "SUPPORT"]) do
      user = user_with_role("SUPPORT")
      assert Authorization.has_role?(user, required)
    end

    check all _ignored <- member_of(["SUPERADMIN"]) do
      user = user_with_role("SUPPORT")
      refute Authorization.has_role?(user, "SUPERADMIN")
    end
  end

  # ---------------------------------------------------------------------------
  # Property 10b: Company role hierarchy is strictly ordered
  # ---------------------------------------------------------------------------

  @tag :property
  property "COMPANY_ADMIN satisfies MANAGER requirement" do
    user = user_fixture()

    check all _ignored <- member_of(@company_roles) do
      company_id = company_id_fixture()

      # Insert a COMPANY_ADMIN role for this user
      Zeny.Repo.insert!(%Zeny.Accounts.UserCompanyRole{
        id: Ecto.UUID.generate(),
        user_id: user.id,
        company_id: company_id,
        role: "COMPANY_ADMIN",
        created_at: DateTime.utc_now() |> DateTime.truncate(:second)
      })

      assert Authorization.has_permission?(user, company_id, "MANAGER")
      assert Authorization.has_permission?(user, company_id, "COMPANY_ADMIN")
    end
  end

  @tag :property
  property "MANAGER does not satisfy COMPANY_ADMIN requirement" do
    user = user_fixture()

    check all _ignored <- member_of(@company_roles) do
      company_id = company_id_fixture()

      Zeny.Repo.insert!(%Zeny.Accounts.UserCompanyRole{
        id: Ecto.UUID.generate(),
        user_id: user.id,
        company_id: company_id,
        role: "MANAGER",
        created_at: DateTime.utc_now() |> DateTime.truncate(:second)
      })

      assert Authorization.has_permission?(user, company_id, "MANAGER")
      refute Authorization.has_permission?(user, company_id, "COMPANY_ADMIN")
    end
  end

  @tag :property
  property "SUPPORT bypasses all company role checks" do
    check all required <- member_of(@company_roles) do
      company_id = Ecto.UUID.generate()
      user = user_with_role("SUPPORT")
      # No user_company_roles row — SUPPORT bypasses the check
      assert Authorization.has_permission?(user, company_id, required)
    end
  end
end
