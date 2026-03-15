defmodule Zeny.Companies.InvitationPropertyTest do
  use Zeny.DataCase, async: true
  use ExUnitProperties

  alias Zeny.Accounts
  alias Zeny.Accounts.UserCompanyRole
  alias Zeny.Companies
  alias Zeny.Repo

  @moduledoc """
  Property-based tests for the manager invitation system.

  Property 24: Invitation acceptance creates role assignment
  Validates: Requirements 11.3
  """

  # bcrypt is slow — give property tests extra time
  @moduletag timeout: 300_000

  # ---------------------------------------------------------------------------
  # Generators
  # ---------------------------------------------------------------------------

  defp valid_username_gen do
    string(:alphanumeric, min_length: 3, max_length: 30)
  end

  defp valid_password_gen do
    gen all base <- string(:alphanumeric, min_length: 6, max_length: 20) do
      "A1" <> String.downcase(base)
    end
  end

  defp role_gen do
    member_of(["MANAGER", "COMPANY_ADMIN"])
  end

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
        name: "Company #{System.unique_integer([:positive])}",
        contact_email: "contact#{System.unique_integer()}@example.com"
      })

    company
  end

  # ---------------------------------------------------------------------------
  # Property 24: Invitation acceptance creates role assignment
  # Validates: Requirements 11.3
  # ---------------------------------------------------------------------------

  @tag :property
  property "accepting a valid invitation creates a user_company_role record" do
    check all username <- valid_username_gen(),
              password <- valid_password_gen(),
              role <- role_gen(),
              max_runs: 5 do
      admin = create_user()
      company = create_company_for(admin)
      invite_email = "invited#{System.unique_integer()}@example.com"

      {:ok, %{token: token}} =
        Companies.invite_manager(admin, company.id, invite_email, role)

      invited_user =
        create_user(%{
          email: "accepted#{System.unique_integer()}@example.com",
          username: username,
          password: password
        })

      assert {:ok, %{role: assigned_role, invitation: accepted_inv}} =
               Companies.accept_invitation(invited_user, token)

      assert assigned_role.user_id == invited_user.id
      assert assigned_role.company_id == company.id
      assert assigned_role.role == role
      assert accepted_inv.accepted_at != nil

      db_role =
        Repo.get_by(UserCompanyRole,
          user_id: invited_user.id,
          company_id: company.id
        )

      assert db_role != nil
      assert db_role.role == role
    end
  end
end
