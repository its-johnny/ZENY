defmodule Zeny.Accounts.GdprTest do
  @moduledoc "Unit tests for GDPR compliance: data export, account deletion, and audit log retention."

  use Zeny.DataCase, async: true

  import Ecto.Query
  import Zeny.AccountsFixtures

  alias Zeny.Accounts
  alias Zeny.Accounts.Session
  alias Zeny.Auth.RefreshToken
  alias Zeny.Repo

  # ---------------------------------------------------------------------------
  # Data export — Requirement 9.1
  # ---------------------------------------------------------------------------

  describe "request_data_export/1" do
    test "enqueues a DataExportWorker job with the correct user_id" do
      user = user_fixture()

      Oban.Testing.with_testing_mode(:manual, fn ->
        assert {:ok, :export_queued} = Accounts.request_data_export(user.id)

        assert_enqueued(
          worker: Zeny.Workers.DataExportWorker,
          args: %{"user_id" => user.id}
        )
      end)
    end
  end

  # ---------------------------------------------------------------------------
  # Account deletion — Requirements 9.4, 9.5
  # ---------------------------------------------------------------------------

  describe "delete_account/2" do
    test "anonymizes PII fields while keeping the user row" do
      user = user_fixture()

      assert {:ok, :account_deleted} = Accounts.delete_account(user, "Password1!")

      updated = Repo.get!(Zeny.Accounts.User, user.id)

      # Row still exists
      assert updated.id == user.id

      # PII is anonymized
      assert updated.email == "deleted_#{user.id}@deleted.zeny.es"
      assert updated.username == "deleted_#{String.slice(user.id, 0, 8)}"
      assert is_nil(updated.phone)
      assert is_nil(updated.avatar_url)
      assert is_nil(updated.verified_at)

      # Password hash replaced — original password no longer works
      refute Bcrypt.verify_pass("Password1!", updated.password_hash)
    end

    test "rejects wrong password" do
      user = user_fixture()

      assert {:error, :invalid_password} = Accounts.delete_account(user, "WrongPass1!")

      # User row must be untouched
      still_there = Repo.get!(Zeny.Accounts.User, user.id)
      assert still_there.email == user.email
    end

    test "deletes all sessions on account deletion" do
      user = user_fixture()
      {:ok, _} = Accounts.create_session(user.id)
      {:ok, _} = Accounts.create_session(user.id)

      assert {:ok, :account_deleted} = Accounts.delete_account(user, "Password1!")

      sessions = Repo.all(from s in Session, where: s.user_id == ^user.id)
      assert sessions == []
    end

    test "deletes all refresh tokens on account deletion" do
      user = user_fixture()

      now = DateTime.utc_now() |> DateTime.truncate(:second)

      Repo.insert!(%RefreshToken{
        user_id: user.id,
        token_hash: "somehash",
        expires_at: DateTime.add(now, 3600, :second),
        created_at: now
      })

      assert {:ok, :account_deleted} = Accounts.delete_account(user, "Password1!")

      tokens = Repo.all(from rt in RefreshToken, where: rt.user_id == ^user.id)
      assert tokens == []
    end

    test "creates an audit log entry after deletion — Requirement 9.5" do
      user = user_fixture()
      user_id = user.id
      {:ok, user_id_bin} = Ecto.UUID.dump(user_id)

      assert {:ok, :account_deleted} = Accounts.delete_account(user, "Password1!")

      actions =
        Repo.all(
          from a in "audit_logs",
            where: a.user_id == ^user_id_bin,
            select: a.action
        )

      assert "account_deleted" in actions
    end

    test "user row still exists after deletion (audit log FK preserved)" do
      user = user_fixture()

      assert {:ok, :account_deleted} = Accounts.delete_account(user, "Password1!")

      assert Repo.get(Zeny.Accounts.User, user.id) != nil
    end
  end
end
