defmodule Zeny.Companies.CompanyCreationPropertyTest do
  use Zeny.DataCase, async: true
  use ExUnitProperties

  import Ecto.Query

  alias Zeny.Accounts
  alias Zeny.Accounts.UserCompanyRole
  alias Zeny.Companies
  alias Zeny.Repo

  @moduledoc """
  Property-based tests for company creation.

  Property 23: Company creation assigns admin role
  Validates: Requirements 10.1
  """

  @moduletag timeout: 120_000

  # ---------------------------------------------------------------------------
  # Generators
  # ---------------------------------------------------------------------------

  defp valid_company_name_gen do
    string(:alphanumeric, min_length: 2, max_length: 50)
  end

  defp valid_email_gen do
    gen all local <- string(:alphanumeric, min_length: 3, max_length: 15),
            domain <- string(:alphanumeric, min_length: 3, max_length: 10) do
      "#{local}@#{domain}.com"
    end
  end

  defp valid_user_attrs_gen do
    gen all email <- valid_email_gen(),
            username <- string(:alphanumeric, min_length: 3, max_length: 20) do
      %{email: email, username: username, password: "Password1"}
    end
  end

  # ---------------------------------------------------------------------------
  # Property 23: Company creation assigns admin role
  # Validates: Requirements 10.1
  # ---------------------------------------------------------------------------

  @tag :property
  property "company creation always assigns COMPANY_ADMIN role to the creator" do
    check all user_attrs <- valid_user_attrs_gen(),
              company_name <- valid_company_name_gen(),
              contact_email <- valid_email_gen(),
              max_runs: 10 do
      {:ok, user} = Accounts.register_user(user_attrs)

      attrs = %{name: company_name, contact_email: contact_email}

      assert {:ok, %{company: company, role: role}} = Companies.create_company(user.id, attrs)

      # The returned role struct must be COMPANY_ADMIN
      assert role.role == "COMPANY_ADMIN"
      assert role.user_id == user.id
      assert role.company_id == company.id

      # The role must also be persisted in the database
      db_role = Repo.get_by(UserCompanyRole, user_id: user.id, company_id: company.id)
      assert db_role != nil
      assert db_role.role == "COMPANY_ADMIN"
    end
  end

  @tag :property
  property "company creation is atomic — no company without a role assignment" do
    check all user_attrs <- valid_user_attrs_gen(),
              company_name <- valid_company_name_gen(),
              contact_email <- valid_email_gen(),
              max_runs: 5 do
      {:ok, user} = Accounts.register_user(user_attrs)

      attrs = %{name: company_name, contact_email: contact_email}

      {:ok, %{company: company}} = Companies.create_company(user.id, attrs)

      # Exactly one role assignment must exist for this company
      roles = Repo.all(from r in UserCompanyRole, where: r.company_id == ^company.id)
      assert length(roles) == 1
      assert hd(roles).role == "COMPANY_ADMIN"
    end
  end
end
