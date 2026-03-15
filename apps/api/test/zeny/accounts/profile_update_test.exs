defmodule Zeny.Accounts.ProfileUpdateTest do
  use Zeny.DataCase, async: true

  alias Zeny.Accounts
  alias Zeny.AccountsFixtures

  @moduledoc """
  Unit tests for user profile update operations.

  Requirements: 8.1, 8.4, 29.7, 30.7
  """

  describe "update_profile/2" do
    test "updates username successfully" do
      user = AccountsFixtures.user_fixture()
      new_username = "newuser#{System.unique_integer([:positive])}"

      assert {:ok, updated} = Accounts.update_profile(user, %{username: new_username})
      assert updated.username == new_username
    end

    test "rejects username shorter than 3 characters" do
      user = AccountsFixtures.user_fixture()

      assert {:error, changeset} = Accounts.update_profile(user, %{username: "ab"})
      assert errors_on(changeset)[:username]
    end

    test "rejects username longer than 50 characters" do
      user = AccountsFixtures.user_fixture()
      long_username = String.duplicate("a", 51)

      assert {:error, changeset} = Accounts.update_profile(user, %{username: long_username})
      assert errors_on(changeset)[:username]
    end

    test "rejects duplicate username" do
      existing = AccountsFixtures.user_fixture()
      user = AccountsFixtures.user_fixture()

      assert {:error, changeset} = Accounts.update_profile(user, %{username: existing.username})
      assert errors_on(changeset)[:username]
    end

    # Language preference (Requirement 29.7)
    test "updates language preference to EN" do
      user = AccountsFixtures.user_fixture()

      assert {:ok, updated} = Accounts.update_profile(user, %{language: "EN"})
      assert updated.language == "EN"
    end

    test "updates language preference to ES" do
      user = AccountsFixtures.user_fixture()

      assert {:ok, updated} = Accounts.update_profile(user, %{language: "ES"})
      assert updated.language == "ES"
    end

    test "rejects invalid language code" do
      user = AccountsFixtures.user_fixture()

      assert {:error, changeset} = Accounts.update_profile(user, %{language: "FR"})
      assert errors_on(changeset)[:language]
    end

    # Theme preference (Requirement 30.7)
    test "updates theme preference to light" do
      user = AccountsFixtures.user_fixture()

      assert {:ok, updated} = Accounts.update_profile(user, %{theme: "light"})
      assert updated.theme == "light"
    end

    test "updates theme preference to dark" do
      user = AccountsFixtures.user_fixture()

      assert {:ok, updated} = Accounts.update_profile(user, %{theme: "dark"})
      assert updated.theme == "dark"
    end

    test "rejects invalid theme value" do
      user = AccountsFixtures.user_fixture()

      assert {:error, changeset} = Accounts.update_profile(user, %{theme: "blue"})
      assert errors_on(changeset)[:theme]
    end

    # Notification preferences (Requirement 8.4)
    test "updates notification preferences — disable email" do
      user = AccountsFixtures.user_fixture()
      prefs = %{"email" => false, "push" => true, "sms" => false}

      assert {:ok, updated} = Accounts.update_profile(user, %{notification_preferences: prefs})
      assert updated.notification_preferences["email"] == false
      assert updated.notification_preferences["push"] == true
    end

    test "updates notification preferences — enable sms" do
      user = AccountsFixtures.user_fixture()
      prefs = %{"email" => true, "push" => true, "sms" => true}

      assert {:ok, updated} = Accounts.update_profile(user, %{notification_preferences: prefs})
      assert updated.notification_preferences["sms"] == true
    end

    test "rejects notification preferences with unknown keys" do
      user = AccountsFixtures.user_fixture()
      prefs = %{"email" => true, "unknown_key" => true}

      assert {:error, changeset} = Accounts.update_profile(user, %{notification_preferences: prefs})
      assert errors_on(changeset)[:notification_preferences]
    end

    test "rejects notification preferences with non-boolean values" do
      user = AccountsFixtures.user_fixture()
      prefs = %{"email" => "yes", "push" => true, "sms" => false}

      assert {:error, changeset} = Accounts.update_profile(user, %{notification_preferences: prefs})
      assert errors_on(changeset)[:notification_preferences]
    end

    test "partial update only changes provided fields" do
      user = AccountsFixtures.user_fixture()
      original_language = user.language

      assert {:ok, updated} = Accounts.update_profile(user, %{theme: "light"})
      assert updated.theme == "light"
      assert updated.language == original_language
    end

    test "empty attrs returns unchanged user" do
      user = AccountsFixtures.user_fixture()

      assert {:ok, updated} = Accounts.update_profile(user, %{})
      assert updated.username == user.username
      assert updated.language == user.language
      assert updated.theme == user.theme
    end
  end

  describe "request_email_change/2" do
    test "stores pending_email for a valid new email" do
      user = AccountsFixtures.user_fixture()
      new_email = "newemail#{System.unique_integer([:positive])}@example.com"

      assert {:ok, updated} = Accounts.request_email_change(user, new_email)
      assert updated.pending_email == new_email
      # Original email is unchanged
      assert updated.email == user.email
    end

    test "rejects invalid email format" do
      user = AccountsFixtures.user_fixture()

      assert {:error, changeset} = Accounts.request_email_change(user, "not-an-email")
      assert errors_on(changeset)[:pending_email]
    end

    test "rejects empty email" do
      user = AccountsFixtures.user_fixture()

      assert {:error, changeset} = Accounts.request_email_change(user, "")
      assert errors_on(changeset)[:pending_email]
    end
  end
end
