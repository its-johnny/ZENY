defmodule Zeny.Accounts.AuthenticationTest do
  use Zeny.DataCase, async: true

  @moduledoc "Unit tests for user authentication and account lockout."

  alias Zeny.Accounts
  alias Zeny.Accounts.User
  alias Zeny.Repo
  import Zeny.AccountsFixtures

  describe "authenticate_user/2" do
    test "valid credentials return the user" do
      user = user_fixture()
      assert {:ok, authenticated} = Accounts.authenticate_user(user.email, "Password1!")
      assert authenticated.id == user.id
    end

    test "wrong password returns :invalid_credentials" do
      user = user_fixture()
      assert {:error, :invalid_credentials} = Accounts.authenticate_user(user.email, "WrongPass1!")
    end

    test "non-existent email returns :invalid_credentials" do
      assert {:error, :invalid_credentials} =
               Accounts.authenticate_user("nobody@example.com", "Password1!")
    end

    test "successful login resets failed_login_attempts counter" do
      user = user_fixture()
      # Trigger a couple of failures first
      Accounts.authenticate_user(user.email, "WrongPass1!")
      Accounts.authenticate_user(user.email, "WrongPass1!")

      {:ok, authenticated} = Accounts.authenticate_user(user.email, "Password1!")
      assert authenticated.failed_login_attempts == 0
      assert is_nil(authenticated.locked_until)
    end
  end

  describe "account lockout" do
    test "account is locked after 5 failed attempts" do
      user = user_fixture()

      for _ <- 1..5 do
        Accounts.authenticate_user(user.email, "WrongPass1!")
      end

      assert {:error, :account_locked} = Accounts.authenticate_user(user.email, "WrongPass1!")
    end

    test "locked account rejects even correct password" do
      user = user_fixture()

      for _ <- 1..5 do
        Accounts.authenticate_user(user.email, "WrongPass1!")
      end

      assert {:error, :account_locked} = Accounts.authenticate_user(user.email, "Password1!")
    end

    test "account_locked?/1 returns false when locked_until is nil" do
      user = user_fixture()
      refute Accounts.account_locked?(user)
    end

    test "account_locked?/1 returns true when locked_until is in the future" do
      user = user_fixture()

      locked_user =
        user
        |> User.lockout_changeset(%{
          locked_until: DateTime.add(DateTime.utc_now(), 900, :second)
        })
        |> Repo.update!()

      assert Accounts.account_locked?(locked_user)
    end

    test "account_locked?/1 returns false when locked_until is in the past" do
      user = user_fixture()

      expired_lock_user =
        user
        |> User.lockout_changeset(%{
          locked_until: DateTime.add(DateTime.utc_now(), -1, :second)
        })
        |> Repo.update!()

      refute Accounts.account_locked?(expired_lock_user)
    end

    test "failed_login_attempts increments on each failure" do
      user = user_fixture()
      Accounts.authenticate_user(user.email, "WrongPass1!")
      updated = Accounts.get_user(user.id)
      assert updated.failed_login_attempts == 1

      Accounts.authenticate_user(user.email, "WrongPass1!")
      updated2 = Accounts.get_user(user.id)
      assert updated2.failed_login_attempts == 2
    end

    test "locked_until is set after 5th failed attempt" do
      user = user_fixture()

      for _ <- 1..5 do
        Accounts.authenticate_user(user.email, "WrongPass1!")
      end

      updated = Accounts.get_user(user.id)
      assert updated.failed_login_attempts == 5
      assert not is_nil(updated.locked_until)
      assert DateTime.compare(updated.locked_until, DateTime.utc_now()) == :gt
    end

    test "lockout duration is approximately 15 minutes" do
      user = user_fixture()

      for _ <- 1..5 do
        Accounts.authenticate_user(user.email, "WrongPass1!")
      end

      updated = Accounts.get_user(user.id)
      diff = DateTime.diff(updated.locked_until, DateTime.utc_now(), :second)
      # Allow a few seconds of tolerance
      assert diff >= 14 * 60
      assert diff <= 15 * 60 + 5
    end
  end

  describe "create_session/2" do
    test "creates a session for the user" do
      user = user_fixture()
      assert {:ok, session} = Accounts.create_session(user.id)
      assert session.user_id == user.id
    end

    test "stores device info in the session" do
      user = user_fixture()
      device_info = %{device_type: "mobile", device_name: "iPhone 15", ip_address: "127.0.0.1"}
      assert {:ok, session} = Accounts.create_session(user.id, device_info)
      assert session.device_type == "mobile"
      assert session.device_name == "iPhone 15"
      assert session.ip_address == "127.0.0.1"
    end

    test "lists sessions for a user" do
      user = user_fixture()
      {:ok, _} = Accounts.create_session(user.id)
      {:ok, _} = Accounts.create_session(user.id)
      sessions = Accounts.list_sessions(user.id)
      assert length(sessions) == 2
    end

    test "delete_session/2 removes the session" do
      user = user_fixture()
      {:ok, session} = Accounts.create_session(user.id)
      assert {:ok, _} = Accounts.delete_session(session.id, user.id)
      assert Accounts.list_sessions(user.id) == []
    end

    test "delete_session/2 returns error for wrong user" do
      user1 = user_fixture()
      user2 = user_fixture()
      {:ok, session} = Accounts.create_session(user1.id)
      assert {:error, :not_found} = Accounts.delete_session(session.id, user2.id)
    end
  end
end
