defmodule Zeny.Accounts.SessionManagementTest do
  use Zeny.DataCase, async: true

  @moduledoc "Unit tests for session management functions."

  alias Zeny.Accounts
  alias Zeny.Accounts.Session
  alias Zeny.Auth.Tokens
  alias Zeny.Repo
  alias Zeny.Workers.SessionCleanupWorker
  import Zeny.AccountsFixtures

  describe "create_session/2" do
    test "creates a session with no device info" do
      user = user_fixture()
      assert {:ok, session} = Accounts.create_session(user.id)
      assert session.user_id == user.id
      assert not is_nil(session.last_active_at)
    end

    test "creates a session with full device info" do
      user = user_fixture()

      device_info = %{
        device_type: "mobile",
        device_name: "iPhone 15 Pro",
        ip_address: "192.168.1.1",
        user_agent: "Mozilla/5.0"
      }

      assert {:ok, session} = Accounts.create_session(user.id, device_info)
      assert session.device_type == "mobile"
      assert session.device_name == "iPhone 15 Pro"
      assert session.ip_address == "192.168.1.1"
      assert session.user_agent == "Mozilla/5.0"
    end

    test "creates a session with partial device info" do
      user = user_fixture()
      assert {:ok, session} = Accounts.create_session(user.id, %{device_type: "desktop"})
      assert session.device_type == "desktop"
      assert is_nil(session.device_name)
    end
  end

  describe "list_user_sessions/1" do
    test "returns empty list when user has no sessions" do
      user = user_fixture()
      assert Accounts.list_user_sessions(user.id) == []
    end

    test "returns all sessions for a user" do
      user = user_fixture()
      {:ok, _} = Accounts.create_session(user.id, %{device_type: "mobile"})
      {:ok, _} = Accounts.create_session(user.id, %{device_type: "desktop"})
      sessions = Accounts.list_user_sessions(user.id)
      assert length(sessions) == 2
    end

    test "orders sessions by most recently active first" do
      user = user_fixture()
      {:ok, s1} = Accounts.create_session(user.id)
      {:ok, s2} = Accounts.create_session(user.id)

      # Touch s1 to make it more recent
      Accounts.update_session_activity(s1.id)

      [first | _] = Accounts.list_user_sessions(user.id)
      assert first.id == s1.id
      _ = s2
    end

    test "does not return sessions for other users" do
      user1 = user_fixture()
      user2 = user_fixture()
      {:ok, _} = Accounts.create_session(user1.id)
      assert Accounts.list_user_sessions(user2.id) == []
    end
  end

  describe "update_session_activity/1" do
    test "updates last_active_at for an existing session" do
      user = user_fixture()
      {:ok, session} = Accounts.create_session(user.id)
      original_time = session.last_active_at

      # Backdate the session so the update is clearly later
      backdated =
        DateTime.add(original_time, -120, :second) |> DateTime.truncate(:second)

      session
      |> Session.changeset(%{last_active_at: backdated})
      |> Repo.update!()

      assert {:ok, updated} = Accounts.update_session_activity(session.id)
      assert DateTime.compare(updated.last_active_at, backdated) == :gt
    end

    test "returns error for non-existent session" do
      assert {:error, :not_found} =
               Accounts.update_session_activity(Ecto.UUID.generate())
    end
  end

  describe "revoke_session/2" do
    test "deletes the session" do
      user = user_fixture()
      {:ok, session} = Accounts.create_session(user.id)
      assert {:ok, _} = Accounts.revoke_session(session.id, user.id)
      assert Accounts.list_user_sessions(user.id) == []
    end

    test "returns error when session belongs to another user" do
      user1 = user_fixture()
      user2 = user_fixture()
      {:ok, session} = Accounts.create_session(user1.id)
      assert {:error, :not_found} = Accounts.revoke_session(session.id, user2.id)
    end

    test "returns error for non-existent session" do
      user = user_fixture()
      assert {:error, :not_found} = Accounts.revoke_session(Ecto.UUID.generate(), user.id)
    end

    test "invalidates matching refresh tokens on revocation" do
      user = user_fixture()
      device_info = %{device_type: "mobile", device_name: "Test Phone"}
      {:ok, session} = Accounts.create_session(user.id, device_info)

      {:ok, %{refresh_token: refresh_token}} =
        Tokens.generate_token_pair(user, %{
          "device_type" => "mobile",
          "device_name" => "Test Phone"
        })

      assert {:ok, _} = Tokens.verify_refresh_token(refresh_token)
      assert {:ok, _} = Accounts.revoke_session(session.id, user.id)
      assert {:error, :not_found} = Tokens.verify_refresh_token(refresh_token)
    end

    test "does not invalidate refresh tokens for other users" do
      user1 = user_fixture()
      user2 = user_fixture()

      {:ok, session1} = Accounts.create_session(user1.id, %{device_type: "mobile"})
      {:ok, %{refresh_token: token2}} = Tokens.generate_token_pair(user2)

      assert {:ok, _} = Accounts.revoke_session(session1.id, user1.id)
      assert {:ok, _} = Tokens.verify_refresh_token(token2)
    end
  end

  describe "session cleanup (SessionCleanupWorker)" do
    test "deletes sessions inactive for more than 30 days" do
      user = user_fixture()
      {:ok, session} = Accounts.create_session(user.id)

      cutoff =
        DateTime.add(DateTime.utc_now(), -31 * 24 * 60 * 60, :second)
        |> DateTime.truncate(:second)

      session
      |> Session.changeset(%{last_active_at: cutoff})
      |> Repo.update!()

      assert :ok = SessionCleanupWorker.perform(%Oban.Job{args: %{}})
      assert Accounts.list_user_sessions(user.id) == []
    end

    test "keeps sessions active within 30 days" do
      user = user_fixture()
      {:ok, _session} = Accounts.create_session(user.id)

      assert :ok = SessionCleanupWorker.perform(%Oban.Job{args: %{}})
      assert length(Accounts.list_user_sessions(user.id)) == 1
    end

    test "enforces max 10 sessions per user, removing oldest" do
      user = user_fixture()

      sessions =
        Enum.map(1..12, fn i ->
          {:ok, s} = Accounts.create_session(user.id, %{device_name: "Device #{i}"})
          offset = i * 60

          active_at =
            DateTime.add(DateTime.utc_now(), -offset, :second)
            |> DateTime.truncate(:second)

          s
          |> Session.changeset(%{last_active_at: active_at})
          |> Repo.update!()
        end)

      assert :ok = SessionCleanupWorker.perform(%Oban.Job{args: %{}})

      remaining = Accounts.list_user_sessions(user.id)
      assert length(remaining) == 10

      oldest_two_ids =
        sessions
        |> Enum.sort_by(& &1.last_active_at)
        |> Enum.take(2)
        |> Enum.map(& &1.id)

      remaining_ids = Enum.map(remaining, & &1.id)

      Enum.each(oldest_two_ids, fn id ->
        refute id in remaining_ids
      end)
    end
  end
end
