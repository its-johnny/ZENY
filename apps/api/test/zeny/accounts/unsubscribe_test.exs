defmodule Zeny.Accounts.UnsubscribeTest do
  @moduledoc """
  Unit tests for Zeny.Accounts.Unsubscribe.

  Tests cover:
  - Token generation
  - Successful unsubscribe sets email preference to false
  - Invalid token returns error

  Requirements: 41.5, 41.6, 62.6
  """

  use Zeny.DataCase, async: true

  import Zeny.AccountsFixtures

  alias Zeny.Accounts
  alias Zeny.Accounts.Unsubscribe
  alias Zeny.Repo

  # ---------------------------------------------------------------------------
  # generate_token/1
  # ---------------------------------------------------------------------------

  describe "generate_token/1" do
    test "generates a token for a user without one" do
      user = user_fixture()
      assert is_nil(user.unsubscribe_token)

      assert {:ok, token} = Unsubscribe.generate_token(user)

      assert is_binary(token)
      assert String.length(token) > 20

      # Token is persisted
      updated = Repo.get!(Zeny.Accounts.User, user.id)
      assert updated.unsubscribe_token == token
    end

    test "returns existing token without regenerating" do
      user = user_fixture()

      {:ok, token1} = Unsubscribe.generate_token(user)
      updated_user = Repo.get!(Zeny.Accounts.User, user.id)

      {:ok, token2} = Unsubscribe.generate_token(updated_user)

      assert token1 == token2
    end

    test "generates unique tokens for different users" do
      user1 = user_fixture()
      user2 = user_fixture()

      {:ok, token1} = Unsubscribe.generate_token(user1)
      {:ok, token2} = Unsubscribe.generate_token(user2)

      refute token1 == token2
    end
  end

  # ---------------------------------------------------------------------------
  # unsubscribe/1
  # ---------------------------------------------------------------------------

  describe "unsubscribe/1" do
    test "sets notification_preferences email to false for valid token" do
      user = user_fixture()
      {:ok, token} = Unsubscribe.generate_token(user)

      assert {:ok, updated_user} = Unsubscribe.unsubscribe(token)

      assert updated_user.notification_preferences["email"] == false
    end

    test "preserves other notification preferences when unsubscribing" do
      user = user_fixture()

      # Set push to true
      {:ok, user} =
        Accounts.update_profile(user, %{
          notification_preferences: %{"email" => true, "push" => true, "sms" => false}
        })

      {:ok, token} = Unsubscribe.generate_token(user)
      assert {:ok, updated_user} = Unsubscribe.unsubscribe(token)

      assert updated_user.notification_preferences["email"] == false
      assert updated_user.notification_preferences["push"] == true
      assert updated_user.notification_preferences["sms"] == false
    end

    test "returns error for invalid token" do
      assert {:error, :invalid_token} = Unsubscribe.unsubscribe("invalid_token_xyz")
    end

    test "returns error for nil token" do
      assert {:error, :invalid_token} = Unsubscribe.unsubscribe(nil)
    end

    test "returns error for empty string token" do
      assert {:error, :invalid_token} = Unsubscribe.unsubscribe("")
    end

    test "persists the unsubscribed preference to the database" do
      user = user_fixture()
      {:ok, token} = Unsubscribe.generate_token(user)

      assert {:ok, _} = Unsubscribe.unsubscribe(token)

      reloaded = Repo.get!(Zeny.Accounts.User, user.id)
      assert reloaded.notification_preferences["email"] == false
    end
  end

  # ---------------------------------------------------------------------------
  # unsubscribe_url/1
  # ---------------------------------------------------------------------------

  describe "unsubscribe_url/1" do
    test "returns a URL containing the unsubscribe token" do
      user = user_fixture()

      assert {:ok, url} = Unsubscribe.unsubscribe_url(user)

      assert String.contains?(url, "/unsubscribe?token=")
    end

    test "returns the same URL on repeated calls (token is stable)" do
      user = user_fixture()

      {:ok, url1} = Unsubscribe.unsubscribe_url(user)
      updated_user = Repo.get!(Zeny.Accounts.User, user.id)
      {:ok, url2} = Unsubscribe.unsubscribe_url(updated_user)

      assert url1 == url2
    end

    test "URL contains the api_url base" do
      user = user_fixture()
      api_url = Application.get_env(:zeny, :api_url, "http://localhost:4000")

      assert {:ok, url} = Unsubscribe.unsubscribe_url(user)

      assert String.starts_with?(url, api_url)
    end
  end
end
