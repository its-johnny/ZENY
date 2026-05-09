defmodule ZenyWeb.Resolvers.ProfileResolverTest do
  @moduledoc """
  Unit tests for ZenyWeb.Resolvers.ProfileResolver.

  Focuses on: auth guards, enriched user shape (verified + company_roles),
  authorization rules (who can access whose profile), and error propagation.

  Requirements: 8.1, 8.2, 8.4, 35.2
  """

  use Zeny.DataCase, async: true

  alias Zeny.Accounts
  alias Zeny.Companies
  alias ZenyWeb.Resolvers.ProfileResolver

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

  defp auth_ctx(user), do: %{context: %{current_user: user}}

  # ---------------------------------------------------------------------------
  # current_user/3
  # ---------------------------------------------------------------------------

  describe "current_user/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} = ProfileResolver.current_user(nil, %{}, %{})
    end

    test "returns enriched user with verified and company_roles fields" do
      user = create_user()
      assert {:ok, result} = ProfileResolver.current_user(nil, %{}, auth_ctx(user))
      assert result.id == user.id
      assert Map.has_key?(result, :verified)
      assert Map.has_key?(result, :company_roles)
      assert is_list(result.company_roles)
    end

    test "verified is false for a newly registered user" do
      user = create_user()
      assert {:ok, result} = ProfileResolver.current_user(nil, %{}, auth_ctx(user))
      assert result.verified == false
    end

    test "company_roles includes COMPANY_ADMIN role after creating a company" do
      user = create_user()
      {:ok, _} = Companies.create_company(user.id, %{name: "Acme", contact_email: "a@acme.com"})

      assert {:ok, result} = ProfileResolver.current_user(nil, %{}, auth_ctx(user))
      assert length(result.company_roles) == 1
      assert hd(result.company_roles).role == "COMPANY_ADMIN"
    end
  end

  # ---------------------------------------------------------------------------
  # get_user/3
  # ---------------------------------------------------------------------------

  describe "get_user/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               ProfileResolver.get_user(nil, %{id: Ecto.UUID.generate()}, %{})
    end

    test "user can retrieve their own profile" do
      user = create_user()
      assert {:ok, result} = ProfileResolver.get_user(nil, %{id: user.id}, auth_ctx(user))
      assert result.id == user.id
    end

    test "regular user cannot access another user's profile" do
      user = create_user()
      other = create_user()

      assert {:error, "unauthorized"} =
               ProfileResolver.get_user(nil, %{id: other.id}, auth_ctx(user))
    end
  end

  # ---------------------------------------------------------------------------
  # list_users/3
  # ---------------------------------------------------------------------------

  describe "list_users/3" do
    test "returns connection shape with edges and page_info" do
      assert {:ok, result} = ProfileResolver.list_users(nil, %{first: 5}, %{})
      assert Map.has_key?(result, :edges)
      assert Map.has_key?(result, :page_info)
      assert is_list(result.edges)
    end

    test "each edge has a node and a cursor" do
      _user = create_user()
      assert {:ok, %{edges: [edge | _]}} = ProfileResolver.list_users(nil, %{first: 1}, %{})
      assert Map.has_key?(edge, :node)
      assert Map.has_key?(edge, :cursor)
      assert is_binary(edge.cursor)
    end

    test "page_info reports has_next_page" do
      assert {:ok, %{page_info: page_info}} = ProfileResolver.list_users(nil, %{first: 1000}, %{})
      assert Map.has_key?(page_info, :has_next_page)
    end
  end

  # ---------------------------------------------------------------------------
  # update_profile/3
  # ---------------------------------------------------------------------------

  describe "update_profile/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               ProfileResolver.update_profile(nil, %{input: %{username: "new"}}, %{})
    end

    test "updates username and returns enriched user" do
      user = create_user()
      new_username = "updated#{System.unique_integer([:positive])}"

      assert {:ok, result} =
               ProfileResolver.update_profile(
                 nil,
                 %{input: %{username: new_username}},
                 auth_ctx(user)
               )

      assert result.username == new_username
      assert Map.has_key?(result, :company_roles)
    end

    test "normalizes Absinthe atom-keyed notification preferences" do
      user = create_user()

      assert {:ok, result} =
               ProfileResolver.update_profile(
                 nil,
                 %{
                   input: %{
                     notification_preferences: %{
                       email: false,
                       push: true,
                       sms: true
                     }
                   }
                 },
                 auth_ctx(user)
               )

      assert result.notification_preferences["email"] == false
      assert result.notification_preferences["push"] == true
      assert result.notification_preferences["sms"] == true
    end

    test "returns validation error for a duplicate username" do
      existing = create_user()
      user = create_user()

      assert {:error, msg} =
               ProfileResolver.update_profile(
                 nil,
                 %{input: %{username: existing.username}},
                 auth_ctx(user)
               )

      assert is_binary(msg)
    end
  end

  # ---------------------------------------------------------------------------
  # update_notification_preferences/3
  # ---------------------------------------------------------------------------

  describe "update_notification_preferences/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               ProfileResolver.update_notification_preferences(
                 nil,
                 %{input: %{email: false}},
                 %{}
               )
    end

    test "updates email channel preference and returns user" do
      user = create_user()

      assert {:ok, result} =
               ProfileResolver.update_notification_preferences(
                 nil,
                 %{input: %{email: false}},
                 auth_ctx(user)
               )

      assert result.id == user.id
    end
  end

  # ---------------------------------------------------------------------------
  # export_data/3
  # ---------------------------------------------------------------------------

  describe "export_data/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} = ProfileResolver.export_data(nil, %{}, %{})
    end

    test "returns a success message string when authenticated" do
      user = create_user()
      assert {:ok, msg} = ProfileResolver.export_data(nil, %{}, auth_ctx(user))
      assert is_binary(msg)
    end
  end

  # ---------------------------------------------------------------------------
  # delete_account/3
  # ---------------------------------------------------------------------------

  describe "delete_account/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               ProfileResolver.delete_account(nil, %{password: "Password1"}, %{})
    end

    test "returns invalid_password for wrong password" do
      user = create_user()

      assert {:error, "invalid_password"} =
               ProfileResolver.delete_account(nil, %{password: "WrongPass!"}, auth_ctx(user))
    end

    test "returns true on successful deletion with correct password" do
      user = create_user()

      assert {:ok, true} =
               ProfileResolver.delete_account(nil, %{password: "Password1"}, auth_ctx(user))
    end
  end

  # ---------------------------------------------------------------------------
  # list_sessions/3
  # ---------------------------------------------------------------------------

  describe "list_sessions/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} = ProfileResolver.list_sessions(nil, %{}, %{})
    end

    test "returns a list of sessions for authenticated user" do
      user = create_user()
      assert {:ok, sessions} = ProfileResolver.list_sessions(nil, %{}, auth_ctx(user))
      assert is_list(sessions)
    end
  end

  # ---------------------------------------------------------------------------
  # revoke_session/3
  # ---------------------------------------------------------------------------

  describe "revoke_session/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               ProfileResolver.revoke_session(nil, %{session_id: Ecto.UUID.generate()}, %{})
    end

    test "returns not_found for a non-existent session id" do
      user = create_user()

      assert {:error, "not_found"} =
               ProfileResolver.revoke_session(
                 nil,
                 %{session_id: Ecto.UUID.generate()},
                 auth_ctx(user)
               )
    end
  end
end
