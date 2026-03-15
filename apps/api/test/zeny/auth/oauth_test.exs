defmodule Zeny.Auth.OAuthTest do
  use Zeny.DataCase, async: true

  alias Zeny.Auth.OAuth
  alias Zeny.Auth.OAuthIdentity
  alias Zeny.Repo

  import Zeny.AccountsFixtures

  # ---------------------------------------------------------------------------
  # Helpers
  # ---------------------------------------------------------------------------

  defp google_auth(uid, email, name \\ "Test User") do
    %Ueberauth.Auth{
      provider: :google,
      uid: uid,
      info: %Ueberauth.Auth.Info{
        email: email,
        name: name,
        image: "https://example.com/avatar.jpg"
      },
      credentials: %Ueberauth.Auth.Credentials{token: "google_access_token"},
      extra: %Ueberauth.Auth.Extra{}
    }
  end

  defp apple_auth(uid, email, name \\ "Apple User") do
    %Ueberauth.Auth{
      provider: :apple,
      uid: uid,
      info: %Ueberauth.Auth.Info{
        email: email,
        name: name,
        image: nil
      },
      credentials: %Ueberauth.Auth.Credentials{token: "apple_id_token"},
      extra: %Ueberauth.Auth.Extra{}
    }
  end

  # ---------------------------------------------------------------------------
  # Google OAuth
  # ---------------------------------------------------------------------------

  describe "authenticate/2 with Google" do
    test "creates a new user and returns tokens for a new Google account" do
      auth = google_auth("google_uid_123", "newuser@gmail.com", "New User")

      assert {:ok, %{access_token: access, refresh_token: refresh}, user} =
               OAuth.authenticate(auth)

      assert is_binary(access)
      assert is_binary(refresh)
      assert user.email == "newuser@gmail.com"
    end

    test "creates an oauth_identity record for new user" do
      auth = google_auth("google_uid_456", "identity@gmail.com")
      {:ok, _tokens, user} = OAuth.authenticate(auth)

      identity = Repo.get_by(OAuthIdentity, user_id: user.id, provider: "google")
      assert identity != nil
      assert identity.uid == "google_uid_456"
    end

    test "returns tokens for an existing Google identity (returning user)" do
      auth = google_auth("google_uid_existing", "returning@gmail.com")
      {:ok, _tokens, user1} = OAuth.authenticate(auth)

      # Authenticate again with same provider + uid
      {:ok, _tokens2, user2} = OAuth.authenticate(auth)

      assert user1.id == user2.id
    end

    test "links Google identity to existing account with matching email" do
      existing_user = user_fixture(%{email: "linked@example.com"})
      auth = google_auth("google_uid_link", "linked@example.com")

      {:ok, _tokens, user} = OAuth.authenticate(auth)

      assert user.id == existing_user.id

      identity = Repo.get_by(OAuthIdentity, user_id: existing_user.id, provider: "google")
      assert identity != nil
    end

    test "does not create duplicate oauth_identity on repeated link" do
      existing_user = user_fixture(%{email: "nodup@example.com"})
      auth = google_auth("google_uid_nodup", "nodup@example.com")

      {:ok, _tokens, _user} = OAuth.authenticate(auth)
      {:ok, _tokens2, _user2} = OAuth.authenticate(auth)

      count =
        Repo.aggregate(
          from(oi in OAuthIdentity,
            where: oi.user_id == ^existing_user.id and oi.provider == "google"
          ),
          :count
        )

      assert count == 1
    end
  end

  # ---------------------------------------------------------------------------
  # Apple Sign-In
  # ---------------------------------------------------------------------------

  describe "authenticate/2 with Apple" do
    test "creates a new user and returns tokens for a new Apple account" do
      auth = apple_auth("apple_uid_123", "appleuser@privaterelay.appleid.com", "Apple User")

      assert {:ok, %{access_token: access, refresh_token: refresh}, user} =
               OAuth.authenticate(auth)

      assert is_binary(access)
      assert is_binary(refresh)
      assert user.email == "appleuser@privaterelay.appleid.com"
    end

    test "creates an oauth_identity record with provider 'apple'" do
      auth = apple_auth("apple_uid_456", "apple2@privaterelay.appleid.com")
      {:ok, _tokens, user} = OAuth.authenticate(auth)

      identity = Repo.get_by(OAuthIdentity, user_id: user.id, provider: "apple")
      assert identity != nil
      assert identity.uid == "apple_uid_456"
    end

    test "returns tokens for an existing Apple identity (returning user)" do
      auth = apple_auth("apple_uid_returning", "apple_ret@privaterelay.appleid.com")
      {:ok, _tokens, user1} = OAuth.authenticate(auth)
      {:ok, _tokens2, user2} = OAuth.authenticate(auth)

      assert user1.id == user2.id
    end

    test "links Apple identity to existing account with matching email" do
      existing_user = user_fixture(%{email: "apple_link@example.com"})
      auth = apple_auth("apple_uid_link", "apple_link@example.com")

      {:ok, _tokens, user} = OAuth.authenticate(auth)

      assert user.id == existing_user.id
    end
  end

  # ---------------------------------------------------------------------------
  # Account creation vs. linking
  # ---------------------------------------------------------------------------

  describe "account creation vs. linking" do
    test "same email via Google and Apple links to the same user account" do
      email = "multiauth@example.com"

      google = google_auth("g_uid_multi", email)
      apple = apple_auth("a_uid_multi", email)

      {:ok, _tokens, user_from_google} = OAuth.authenticate(google)
      {:ok, _tokens, user_from_apple} = OAuth.authenticate(apple)

      assert user_from_google.id == user_from_apple.id

      google_identity = Repo.get_by(OAuthIdentity, user_id: user_from_google.id, provider: "google")
      apple_identity = Repo.get_by(OAuthIdentity, user_id: user_from_google.id, provider: "apple")

      assert google_identity != nil
      assert apple_identity != nil
    end

    test "different emails create separate user accounts" do
      auth1 = google_auth("g_uid_sep1", "sep1@gmail.com")
      auth2 = google_auth("g_uid_sep2", "sep2@gmail.com")

      {:ok, _tokens, user1} = OAuth.authenticate(auth1)
      {:ok, _tokens, user2} = OAuth.authenticate(auth2)

      refute user1.id == user2.id
    end

    test "new OAuth user has a verified_at timestamp set" do
      auth = google_auth("g_uid_verified", "verified_oauth@gmail.com")
      {:ok, _tokens, user} = OAuth.authenticate(auth)

      assert user.verified_at != nil
    end
  end
end
