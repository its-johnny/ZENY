defmodule Zeny.Companies.CompanyTest do
  use Zeny.DataCase, async: true

  alias Zeny.Accounts
  alias Zeny.Accounts.UserCompanyRole
  alias Zeny.Companies
  alias Zeny.Companies.Company
  alias Zeny.Repo

  @moduledoc """
  Unit tests for company creation, update, and logo upload.

  Requirements: 10.1, 10.2, 10.3, 10.5
  """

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

  defp create_company_for(user, overrides \\ %{}) do
    attrs =
      Map.merge(
        %{name: "Acme Corp", contact_email: "contact@acme.com"},
        overrides
      )

    {:ok, result} = Companies.create_company(user.id, attrs)
    result
  end

  # ---------------------------------------------------------------------------
  # Company creation — Requirements 10.1, 10.2, 10.7
  # ---------------------------------------------------------------------------

  describe "create_company/2" do
    test "creates a company with required fields" do
      user = create_user()

      assert {:ok, %{company: company, role: role}} =
               Companies.create_company(user.id, %{
                 name: "Test Co",
                 contact_email: "hello@test.com"
               })

      assert company.name == "Test Co"
      assert company.contact_email == "hello@test.com"
      assert role.role == "COMPANY_ADMIN"
      assert role.user_id == user.id
    end

    test "creates a company with optional fields" do
      user = create_user()

      assert {:ok, %{company: company}} =
               Companies.create_company(user.id, %{
                 name: "Full Co",
                 contact_email: "full@co.com",
                 description: "A full company",
                 website: "https://full.co",
                 settings: %{"feature_x" => true}
               })

      assert company.description == "A full company"
      assert company.website == "https://full.co"
      assert company.settings == %{"feature_x" => true}
    end

    test "assigns creator as COMPANY_ADMIN in user_company_roles table" do
      user = create_user()
      {:ok, %{company: company}} = Companies.create_company(user.id, %{name: "Org", contact_email: "org@org.com"})

      role = Repo.get_by(UserCompanyRole, user_id: user.id, company_id: company.id)
      assert role != nil
      assert role.role == "COMPANY_ADMIN"
    end

    test "returns error when name is missing" do
      user = create_user()

      assert {:error, changeset} =
               Companies.create_company(user.id, %{contact_email: "x@x.com"})

      assert errors_on(changeset)[:name]
    end

    test "returns error when contact_email is missing" do
      user = create_user()

      assert {:error, changeset} =
               Companies.create_company(user.id, %{name: "No Email Co"})

      assert errors_on(changeset)[:contact_email]
    end

    test "returns error when contact_email is invalid" do
      user = create_user()

      assert {:error, changeset} =
               Companies.create_company(user.id, %{name: "Bad Email Co", contact_email: "not-an-email"})

      assert errors_on(changeset)[:contact_email]
    end
  end

  # ---------------------------------------------------------------------------
  # Company update — Requirements 10.3, 10.4
  # ---------------------------------------------------------------------------

  describe "update_company/3" do
    test "COMPANY_ADMIN can update company fields" do
      user = create_user()
      %{company: company} = create_company_for(user)

      assert {:ok, updated} =
               Companies.update_company(user, company.id, %{
                 name: "Updated Name",
                 description: "New description"
               })

      assert updated.name == "Updated Name"
      assert updated.description == "New description"
    end

    test "COMPANY_ADMIN can update contact_email" do
      user = create_user()
      %{company: company} = create_company_for(user)

      assert {:ok, updated} =
               Companies.update_company(user, company.id, %{contact_email: "new@email.com"})

      assert updated.contact_email == "new@email.com"
    end

    test "non-member user cannot update company" do
      owner = create_user()
      outsider = create_user()
      %{company: company} = create_company_for(owner)

      assert {:error, :unauthorized} =
               Companies.update_company(outsider, company.id, %{name: "Hacked"})
    end

    test "MANAGER role cannot update company (requires COMPANY_ADMIN)" do
      owner = create_user()
      manager = create_user()
      %{company: company} = create_company_for(owner)

      {:ok, _} = Companies.assign_role(manager.id, company.id, "MANAGER")

      assert {:error, :unauthorized} =
               Companies.update_company(manager, company.id, %{name: "Manager Update"})
    end

    test "returns error for invalid contact_email on update" do
      user = create_user()
      %{company: company} = create_company_for(user)

      assert {:error, changeset} =
               Companies.update_company(user, company.id, %{contact_email: "bad"})

      assert errors_on(changeset)[:contact_email]
    end

    test "returns not_found for unknown company" do
      user = create_user()
      fake_id = Ecto.UUID.generate()

      assert {:error, :not_found} =
               Companies.update_company(user, fake_id, %{name: "Ghost"})
    end
  end

  # ---------------------------------------------------------------------------
  # Logo upload — Requirements 10.5
  # ---------------------------------------------------------------------------

  describe "upload_logo/4" do
    test "rejects invalid file type" do
      user = create_user()
      %{company: company} = create_company_for(user)

      assert {:error, :invalid_file_type} =
               Companies.upload_logo(user, company.id, "data", "application/pdf")
    end

    test "rejects oversized file" do
      user = create_user()
      %{company: company} = create_company_for(user)

      oversized = :binary.copy(<<0>>, 11 * 1024 * 1024)

      assert {:error, :file_too_large} =
               Companies.upload_logo(user, company.id, oversized, "image/png")
    end

    test "non-member cannot upload logo" do
      owner = create_user()
      outsider = create_user()
      %{company: company} = create_company_for(owner)

      assert {:error, :unauthorized} =
               Companies.upload_logo(outsider, company.id, "data", "image/png")
    end

    test "accepts SVG content type" do
      assert :ok = Zeny.Storage.validate_logo_type("image/svg+xml")
    end

    test "accepts JPEG, PNG, WebP content types" do
      assert :ok = Zeny.Storage.validate_logo_type("image/jpeg")
      assert :ok = Zeny.Storage.validate_logo_type("image/png")
      assert :ok = Zeny.Storage.validate_logo_type("image/webp")
    end

    test "accepts file within 10 MB limit" do
      valid_binary = :binary.copy(<<0>>, 9 * 1024 * 1024)
      assert :ok = Zeny.Storage.validate_logo_size(valid_binary)
    end
  end

  # ---------------------------------------------------------------------------
  # Company schema changeset tests
  # ---------------------------------------------------------------------------

  describe "Company.creation_changeset/2" do
    test "valid attrs produce a valid changeset" do
      cs = Company.creation_changeset(%Company{}, %{name: "Co", contact_email: "a@b.com"})
      assert cs.valid?
    end

    test "missing name produces error" do
      cs = Company.creation_changeset(%Company{}, %{contact_email: "a@b.com"})
      refute cs.valid?
      assert cs.errors[:name]
    end

    test "missing contact_email produces error" do
      cs = Company.creation_changeset(%Company{}, %{name: "Co"})
      refute cs.valid?
      assert cs.errors[:contact_email]
    end
  end

  # ---------------------------------------------------------------------------
  # list_company_managers/1 — Requirements 35.2
  # ---------------------------------------------------------------------------

  describe "list_company_managers/1" do
    test "returns empty list for a company with no additional managers" do
      user = create_user()
      %{company: company} = create_company_for(user)

      # The creator is COMPANY_ADMIN — should appear in the list
      managers = Companies.list_company_managers(company.id)
      assert length(managers) == 1
      assert hd(managers).user_id == user.id
    end

    test "returns all role assignments with preloaded user" do
      owner = create_user()
      manager_user = create_user()
      %{company: company} = create_company_for(owner)
      {:ok, _} = Companies.assign_role(manager_user.id, company.id, "MANAGER")

      managers = Companies.list_company_managers(company.id)
      assert length(managers) == 2

      user_ids = Enum.map(managers, & &1.user_id)
      assert owner.id in user_ids
      assert manager_user.id in user_ids
    end

    test "each result has user preloaded with id, email, username" do
      user = create_user()
      %{company: company} = create_company_for(user)

      [assignment] = Companies.list_company_managers(company.id)
      assert assignment.user != nil
      assert assignment.user.id == user.id
      assert assignment.user.email == user.email
      assert assignment.user.username == user.username
    end

    test "does not return managers from other companies" do
      owner = create_user()
      other_owner = create_user()
      %{company: company} = create_company_for(owner)
      %{company: _other_company} = create_company_for(other_owner)

      managers = Companies.list_company_managers(company.id)
      user_ids = Enum.map(managers, & &1.user_id)
      refute other_owner.id in user_ids
    end
  end
end
