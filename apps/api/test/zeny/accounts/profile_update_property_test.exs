defmodule Zeny.Accounts.ProfileUpdatePropertyTest do
  use Zeny.DataCase, async: true
  use ExUnitProperties

  alias Zeny.Accounts
  alias Zeny.AccountsFixtures

  @moduledoc """
  Property-based tests for user profile update operations.

  Property 25: Username uniqueness on update
  Validates: Requirements 8.1
  """

  # bcrypt is called during user creation — allow extra time
  @moduletag timeout: 300_000

  # ---------------------------------------------------------------------------
  # Generators
  # ---------------------------------------------------------------------------

  defp valid_username_gen do
    gen all base <- string(:alphanumeric, min_length: 3, max_length: 30) do
      # Ensure it starts with a letter to avoid purely numeric usernames
      "u" <> base
    end
  end

  # ---------------------------------------------------------------------------
  # Property 25: Username uniqueness on update
  # ---------------------------------------------------------------------------

  @tag :property
  property "updating to a unique username succeeds" do
    check all new_username <- valid_username_gen(), max_runs: 5 do
      user = AccountsFixtures.user_fixture()

      # Ensure the generated username is not already taken by this user
      unique_username = new_username <> Integer.to_string(System.unique_integer([:positive]))

      assert {:ok, updated} = Accounts.update_profile(user, %{username: unique_username})
      assert updated.username == unique_username
    end
  end

  @tag :property
  property "updating to a duplicate username is rejected" do
    check all _ <- constant(:ok), max_runs: 5 do
      existing_user = AccountsFixtures.user_fixture()
      user_to_update = AccountsFixtures.user_fixture()

      # Try to take the existing user's username
      assert {:error, changeset} =
               Accounts.update_profile(user_to_update, %{username: existing_user.username})

      assert errors_on(changeset)[:username]
    end
  end

  @tag :property
  property "updating language and theme preferences always succeeds with valid values" do
    check all language <- member_of(["ES", "EN"]),
              theme <- member_of(["dark", "light"]),
              max_runs: 5 do
      user = AccountsFixtures.user_fixture()

      assert {:ok, updated} = Accounts.update_profile(user, %{language: language, theme: theme})
      assert updated.language == language
      assert updated.theme == theme
    end
  end
end
