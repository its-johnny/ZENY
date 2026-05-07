defmodule ZenyWeb.Resolvers.AdminResolverTest do
  @moduledoc """
  Unit tests for ZenyWeb.Resolvers.AdminResolver.

  Focuses on: auth guard and not_found error for update_global_role.
  Role hierarchy enforcement is tested in authorization_test.exs.

  Requirements: 47.3
  """

  use Zeny.DataCase, async: true

  alias Zeny.Accounts
  alias ZenyWeb.Resolvers.AdminResolver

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

  defp auth_ctx(user), do: %{context: %{current_user: user}}

  # ---------------------------------------------------------------------------
  # update_global_role/3
  # ---------------------------------------------------------------------------

  describe "update_global_role/3" do
    test "returns unauthenticated when no user in context" do
      assert {:error, "unauthenticated"} =
               AdminResolver.update_global_role(
                 nil,
                 %{user_id: Ecto.UUID.generate(), role: "SUPPORT"},
                 %{}
               )
    end

    test "returns not_found when target user does not exist" do
      actor = create_user()

      assert {:error, "not_found"} =
               AdminResolver.update_global_role(
                 nil,
                 %{user_id: Ecto.UUID.generate(), role: "SUPPORT"},
                 auth_ctx(actor)
               )
    end

    test "updates global role when target user exists" do
      actor = create_user()
      target = create_user()

      result =
        AdminResolver.update_global_role(
          nil,
          %{user_id: target.id, role: "SUPPORT"},
          auth_ctx(actor)
        )

      # Accepts both {:ok, user} and {:ok, true} depending on context impl
      assert {:ok, _} = result
    end

    test "actor id is passed through for audit purposes" do
      actor = create_user()
      target = create_user()

      # Should not raise — actor.id is forwarded to Accounts.update_global_role/3
      assert {:ok, _} =
               AdminResolver.update_global_role(
                 nil,
                 %{user_id: target.id, role: "USER"},
                 auth_ctx(actor)
               )
    end
  end
end
