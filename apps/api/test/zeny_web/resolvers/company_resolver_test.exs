defmodule ZenyWeb.Resolvers.CompanyResolverTest do
  @moduledoc """
  Unit tests for ZenyWeb.Resolvers.CompanyResolver.

  Focuses on: auth guards, connection shape for list queries, error propagation
  (not_found, unauthorized), and correct return shapes for mutations.

  Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 11.1, 11.3, 11.7, 35.2, 35.3
  """

  use Zeny.DataCase, async: true

  alias Zeny.Accounts
  alias Zeny.Companies
  alias ZenyWeb.Resolvers.CompanyResolver

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp create_user(overrides \\ %{}) do
    n = System.unique_integer([:positive])

    attrs =
      Map.merge(
        %{
          email: "user#{n}@example.com",
          username: "user#{n}",
          password: "Password1"
        },
        overrides
      )

    {:ok, user} = Accounts.register_user(attrs)
    user
  end

  defp create_company_for(user, overrides \\ %{}) do
    n = System.unique_integer([:positive])

    attrs =
      Map.merge(
        %{name: "Co#{n}", contact_email: "co#{n}@co.com"},
        overrides
      )

    {:ok, %{company: company}} = Companies.create_company(user.id, attrs)
    company
  end

  defp auth_ctx(user), do: %{context: %{current_user: user}}

  # ---------------------------------------------------------------------------
  # get_company/3
  # ---------------------------------------------------------------------------

  describe "get_company/3" do
    test "returns company for an existing id" do
      user = create_user()
      company = create_company_for(user)

      assert {:ok, result} = CompanyResolver.get_company(nil, %{id: company.id}, %{})
      assert result.id == company.id
      assert result.name == company.name
    end

    test "returns not_found for a non-existent id" do
      assert {:error, "not_found"} =
               CompanyResolver.get_company(nil, %{id: Ecto.UUID.generate()}, %{})
    end
  end

  # ---------------------------------------------------------------------------
  # my_companies/3
  # ---------------------------------------------------------------------------

  describe "my_companies/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} = CompanyResolver.my_companies(nil, %{}, %{})
    end

    test "returns empty list for user with no companies" do
      user = create_user()
      assert {:ok, []} = CompanyResolver.my_companies(nil, %{}, auth_ctx(user))
    end

    test "returns list of companies the user belongs to" do
      user = create_user()
      company = create_company_for(user)

      assert {:ok, companies} = CompanyResolver.my_companies(nil, %{}, auth_ctx(user))
      ids = Enum.map(companies, & &1.id)
      assert company.id in ids
    end
  end

  # ---------------------------------------------------------------------------
  # my_company/3
  # ---------------------------------------------------------------------------

  describe "my_company/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} = CompanyResolver.my_company(nil, %{}, %{})
    end

    test "returns nil when user has no companies" do
      user = create_user()
      assert {:ok, nil} = CompanyResolver.my_company(nil, %{}, auth_ctx(user))
    end

    test "returns the first company for a user with one company" do
      user = create_user()
      company = create_company_for(user)

      assert {:ok, result} = CompanyResolver.my_company(nil, %{}, auth_ctx(user))
      assert result.id == company.id
    end

    test "returns a company struct (not nil) when user belongs to multiple companies" do
      user = create_user()
      _c1 = create_company_for(user)
      _c2 = create_company_for(user)

      assert {:ok, result} = CompanyResolver.my_company(nil, %{}, auth_ctx(user))
      assert result != nil
      assert Map.has_key?(result, :id)
    end
  end

  # ---------------------------------------------------------------------------
  # list_companies/3
  # ---------------------------------------------------------------------------

  describe "list_companies/3" do
    test "returns connection shape with edges and page_info" do
      assert {:ok, result} = CompanyResolver.list_companies(nil, %{first: 10}, %{})
      assert Map.has_key?(result, :edges)
      assert Map.has_key?(result, :page_info)
      assert is_list(result.edges)
    end

    test "each edge has a node and cursor" do
      user = create_user()
      _company = create_company_for(user)

      assert {:ok, %{edges: edges}} = CompanyResolver.list_companies(nil, %{first: 100}, %{})
      assert Enum.all?(edges, &(Map.has_key?(&1, :node) and Map.has_key?(&1, :cursor)))
    end
  end

  # ---------------------------------------------------------------------------
  # create_company/3
  # ---------------------------------------------------------------------------

  describe "create_company/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               CompanyResolver.create_company(
                 nil,
                 %{input: %{name: "X", contact_email: "x@x.com"}},
                 %{}
               )
    end

    test "creates company and returns company with COMPANY_ADMIN role" do
      user = create_user()

      assert {:ok, result} =
               CompanyResolver.create_company(
                 nil,
                 %{input: %{name: "New Co", contact_email: "new@co.com"}},
                 auth_ctx(user)
               )

      assert Map.has_key?(result, :company)
      assert Map.has_key?(result, :role)
      assert result.company.name == "New Co"
      assert result.role == "COMPANY_ADMIN"
    end

    test "returns validation error for missing required fields" do
      user = create_user()

      assert {:error, msg} =
               CompanyResolver.create_company(nil, %{input: %{name: ""}}, auth_ctx(user))

      assert is_binary(msg)
    end
  end

  # ---------------------------------------------------------------------------
  # update_company/3
  # ---------------------------------------------------------------------------

  describe "update_company/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               CompanyResolver.update_company(
                 nil,
                 %{company_id: Ecto.UUID.generate(), input: %{name: "X"}},
                 %{}
               )
    end

    test "returns not_found for a non-existent company id" do
      user = create_user()

      assert {:error, "not_found"} =
               CompanyResolver.update_company(
                 nil,
                 %{company_id: Ecto.UUID.generate(), input: %{name: "X"}},
                 auth_ctx(user)
               )
    end

    test "returns unauthorized when user is not a company admin" do
      owner = create_user()
      company = create_company_for(owner)
      outsider = create_user()

      assert {:error, "unauthorized"} =
               CompanyResolver.update_company(
                 nil,
                 %{company_id: company.id, input: %{name: "Hacked"}},
                 auth_ctx(outsider)
               )
    end

    test "updates company name when authorized" do
      user = create_user()
      company = create_company_for(user)

      assert {:ok, result} =
               CompanyResolver.update_company(
                 nil,
                 %{company_id: company.id, input: %{name: "Updated Co"}},
                 auth_ctx(user)
               )

      assert result.name == "Updated Co"
    end
  end

  # ---------------------------------------------------------------------------
  # invite_manager/3
  # ---------------------------------------------------------------------------

  describe "invite_manager/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               CompanyResolver.invite_manager(
                 nil,
                 %{input: %{company_id: Ecto.UUID.generate(), email: "m@m.com"}},
                 %{}
               )
    end

    test "returns unauthorized when inviter is not a company admin" do
      owner = create_user()
      company = create_company_for(owner)
      outsider = create_user()

      assert {:error, "unauthorized"} =
               CompanyResolver.invite_manager(
                 nil,
                 %{input: %{company_id: company.id, email: "m@m.com"}},
                 auth_ctx(outsider)
               )
    end

    test "returns true when invitation is sent successfully" do
      user = create_user()
      company = create_company_for(user)

      assert {:ok, true} =
               CompanyResolver.invite_manager(
                 nil,
                 %{input: %{company_id: company.id, email: "newmanager@example.com"}},
                 auth_ctx(user)
               )
    end
  end

  # ---------------------------------------------------------------------------
  # accept_invitation/3
  # ---------------------------------------------------------------------------

  describe "accept_invitation/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               CompanyResolver.accept_invitation(nil, %{token: "sometoken"}, %{})
    end

    test "returns invalid_token for a garbage invitation token" do
      user = create_user()

      assert {:error, "invalid_token"} =
               CompanyResolver.accept_invitation(nil, %{token: "not-a-real-token"}, auth_ctx(user))
    end
  end

  # ---------------------------------------------------------------------------
  # remove_manager/3
  # ---------------------------------------------------------------------------

  describe "remove_manager/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               CompanyResolver.remove_manager(
                 nil,
                 %{company_id: Ecto.UUID.generate(), user_id: Ecto.UUID.generate()},
                 %{}
               )
    end

    test "returns unauthorized when requester is not a company admin" do
      owner = create_user()
      company = create_company_for(owner)
      outsider = create_user()
      target = create_user()

      assert {:error, "unauthorized"} =
               CompanyResolver.remove_manager(
                 nil,
                 %{company_id: company.id, user_id: target.id},
                 auth_ctx(outsider)
               )
    end

    test "returns not_found when target user has no role in the company" do
      user = create_user()
      company = create_company_for(user)
      nonmember = create_user()

      assert {:error, "not_found"} =
               CompanyResolver.remove_manager(
                 nil,
                 %{company_id: company.id, user_id: nonmember.id},
                 auth_ctx(user)
               )
    end
  end
end
