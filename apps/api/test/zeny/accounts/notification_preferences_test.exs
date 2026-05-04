defmodule Zeny.Accounts.NotificationPreferencesTest do
  @moduledoc """
  Unit tests for notification preference management.

  Covers:
  - Preference updates via update_notification_preferences/2
  - Validation of channel keys (email, push, sms)
  - Validation of type keys (account, events, marketing)
  - Deep-merge behaviour (partial updates preserve existing values)
  - Preference enforcement in Zeny.Notifications
  - Global unsubscribe (email channel disabled blocks all email types)

  Requirements: 62.4, 62.5, 62.6
  """

  use Zeny.DataCase, async: true

  import Zeny.AccountsFixtures

  alias Zeny.Accounts
  alias Zeny.Notifications

  # ---------------------------------------------------------------------------
  # update_notification_preferences/2 — preference updates
  # ---------------------------------------------------------------------------

  describe "update_notification_preferences/2 — channel updates" do
    test "disables email channel" do
      user = user_fixture()

      assert {:ok, updated} =
               Accounts.update_notification_preferences(user, %{"email" => false})

      assert updated.notification_preferences["email"] == false
    end

    test "enables sms channel" do
      user = user_fixture()

      assert {:ok, updated} =
               Accounts.update_notification_preferences(user, %{"sms" => true})

      assert updated.notification_preferences["sms"] == true
    end

    test "disables push channel" do
      user = user_fixture()

      assert {:ok, updated} =
               Accounts.update_notification_preferences(user, %{"push" => false})

      assert updated.notification_preferences["push"] == false
    end

    test "updates all channels at once" do
      user = user_fixture()

      prefs = %{"email" => false, "push" => false, "sms" => true}

      assert {:ok, updated} = Accounts.update_notification_preferences(user, prefs)

      assert updated.notification_preferences["email"] == false
      assert updated.notification_preferences["push"] == false
      assert updated.notification_preferences["sms"] == true
    end

    test "partial channel update preserves other channels" do
      user = user_fixture()

      # Disable only email; push and sms should remain at their defaults
      assert {:ok, updated} =
               Accounts.update_notification_preferences(user, %{"email" => false})

      assert updated.notification_preferences["email"] == false
      assert updated.notification_preferences["push"] == true
      assert updated.notification_preferences["sms"] == false
    end
  end

  describe "update_notification_preferences/2 — type updates" do
    test "disables marketing type" do
      user = user_fixture()

      assert {:ok, updated} =
               Accounts.update_notification_preferences(user, %{
                 "types" => %{"marketing" => false}
               })

      assert updated.notification_preferences["types"]["marketing"] == false
    end

    test "disables events type" do
      user = user_fixture()

      assert {:ok, updated} =
               Accounts.update_notification_preferences(user, %{
                 "types" => %{"events" => false}
               })

      assert updated.notification_preferences["types"]["events"] == false
    end

    test "disables account type" do
      user = user_fixture()

      assert {:ok, updated} =
               Accounts.update_notification_preferences(user, %{
                 "types" => %{"account" => false}
               })

      assert updated.notification_preferences["types"]["account"] == false
    end

    test "partial type update preserves other types" do
      user = user_fixture()

      # Disable only marketing; account and events should remain true
      assert {:ok, updated} =
               Accounts.update_notification_preferences(user, %{
                 "types" => %{"marketing" => false}
               })

      assert updated.notification_preferences["types"]["marketing"] == false
      assert updated.notification_preferences["types"]["account"] == true
      assert updated.notification_preferences["types"]["events"] == true
    end

    test "updates all types at once" do
      user = user_fixture()

      types = %{"account" => false, "events" => false, "marketing" => false}

      assert {:ok, updated} =
               Accounts.update_notification_preferences(user, %{"types" => types})

      assert updated.notification_preferences["types"]["account"] == false
      assert updated.notification_preferences["types"]["events"] == false
      assert updated.notification_preferences["types"]["marketing"] == false
    end
  end

  describe "update_notification_preferences/2 — combined channel and type updates" do
    test "updates channels and types together" do
      user = user_fixture()

      prefs = %{
        "email" => false,
        "sms" => true,
        "types" => %{"marketing" => false}
      }

      assert {:ok, updated} = Accounts.update_notification_preferences(user, prefs)

      assert updated.notification_preferences["email"] == false
      assert updated.notification_preferences["sms"] == true
      assert updated.notification_preferences["types"]["marketing"] == false
      # Other types preserved
      assert updated.notification_preferences["types"]["account"] == true
      assert updated.notification_preferences["types"]["events"] == true
    end

    test "persists changes to the database" do
      user = user_fixture()

      assert {:ok, _} =
               Accounts.update_notification_preferences(user, %{"email" => false})

      reloaded = Accounts.get_user(user.id)
      assert reloaded.notification_preferences["email"] == false
    end
  end

  describe "update_notification_preferences/2 — validation" do
    test "rejects unknown channel keys" do
      user = user_fixture()

      assert {:error, changeset} =
               Accounts.update_notification_preferences(user, %{"newsletter" => true})

      assert errors_on(changeset)[:notification_preferences]
    end

    test "rejects non-boolean channel values" do
      user = user_fixture()

      assert {:error, changeset} =
               Accounts.update_notification_preferences(user, %{"email" => "yes"})

      assert errors_on(changeset)[:notification_preferences]
    end

    test "rejects unknown type keys" do
      user = user_fixture()

      assert {:error, changeset} =
               Accounts.update_notification_preferences(user, %{
                 "types" => %{"unknown_type" => true}
               })

      assert errors_on(changeset)[:notification_preferences]
    end

    test "rejects non-boolean type values" do
      user = user_fixture()

      assert {:error, changeset} =
               Accounts.update_notification_preferences(user, %{
                 "types" => %{"marketing" => "no"}
               })

      assert errors_on(changeset)[:notification_preferences]
    end

    test "rejects non-map types value" do
      user = user_fixture()

      assert {:error, changeset} =
               Accounts.update_notification_preferences(user, %{"types" => "all"})

      assert errors_on(changeset)[:notification_preferences]
    end
  end

  # ---------------------------------------------------------------------------
  # Notifications.notifications_enabled?/3 — preference enforcement
  # ---------------------------------------------------------------------------

  describe "notifications_enabled?/3 — channel gate" do
    test "returns true when email channel is enabled" do
      user = user_fixture()

      assert Notifications.notifications_enabled?(user, :email, :account) == true
    end

    test "returns false when email channel is disabled" do
      user = user_fixture()
      {:ok, user} = Accounts.update_notification_preferences(user, %{"email" => false})

      assert Notifications.notifications_enabled?(user, :email, :account) == false
    end

    test "returns false when push channel is disabled" do
      user = user_fixture()
      {:ok, user} = Accounts.update_notification_preferences(user, %{"push" => false})

      assert Notifications.notifications_enabled?(user, :push, :events) == false
    end

    test "returns false when sms channel is disabled" do
      user = user_fixture()
      {:ok, user} = Accounts.update_notification_preferences(user, %{"sms" => false})

      assert Notifications.notifications_enabled?(user, :sms, :marketing) == false
    end
  end

  describe "notifications_enabled?/3 — type gate" do
    test "returns false when marketing type is disabled even if email channel is enabled" do
      user = user_fixture()

      {:ok, user} =
        Accounts.update_notification_preferences(user, %{
          "email" => true,
          "types" => %{"marketing" => false}
        })

      assert Notifications.notifications_enabled?(user, :email, :marketing) == false
    end

    test "returns false when events type is disabled" do
      user = user_fixture()

      {:ok, user} =
        Accounts.update_notification_preferences(user, %{
          "types" => %{"events" => false}
        })

      assert Notifications.notifications_enabled?(user, :email, :events) == false
    end

    test "returns false when account type is disabled" do
      user = user_fixture()

      {:ok, user} =
        Accounts.update_notification_preferences(user, %{
          "types" => %{"account" => false}
        })

      assert Notifications.notifications_enabled?(user, :email, :account) == false
    end

    test "returns true when both channel and type are enabled" do
      user = user_fixture()

      {:ok, user} =
        Accounts.update_notification_preferences(user, %{
          "email" => true,
          "types" => %{"events" => true}
        })

      assert Notifications.notifications_enabled?(user, :email, :events) == true
    end
  end

  # ---------------------------------------------------------------------------
  # Global unsubscribe — email channel disabled blocks all email types
  # ---------------------------------------------------------------------------

  describe "global unsubscribe (email channel disabled)" do
    test "disabling email channel blocks account notifications" do
      user = user_fixture()
      {:ok, user} = Accounts.update_notification_preferences(user, %{"email" => false})

      assert Notifications.notifications_enabled?(user, :email, :account) == false
    end

    test "disabling email channel blocks events notifications" do
      user = user_fixture()
      {:ok, user} = Accounts.update_notification_preferences(user, %{"email" => false})

      assert Notifications.notifications_enabled?(user, :email, :events) == false
    end

    test "disabling email channel blocks marketing notifications" do
      user = user_fixture()
      {:ok, user} = Accounts.update_notification_preferences(user, %{"email" => false})

      assert Notifications.notifications_enabled?(user, :email, :marketing) == false
    end

    test "disabling email channel does not affect push notifications" do
      user = user_fixture()
      {:ok, user} = Accounts.update_notification_preferences(user, %{"email" => false})

      # Push channel is still enabled by default
      assert Notifications.notifications_enabled?(user, :push, :account) == true
    end

    test "send_welcome_email is skipped when email channel is disabled" do
      user = user_fixture()
      {:ok, user} = Accounts.update_notification_preferences(user, %{"email" => false})

      assert {:ok, :skipped} = Notifications.send_welcome_email(user)
    end

    test "send_marketing_email is skipped when email channel is disabled" do
      user = user_fixture()
      {:ok, user} = Accounts.update_notification_preferences(user, %{"email" => false})

      assert {:ok, :skipped} =
               Notifications.send_marketing_email(user, %{
                 subject: "Big sale!",
                 body: "Check out our deals"
               })
    end

    test "send_marketing_email is skipped when marketing type is disabled" do
      user = user_fixture()

      {:ok, user} =
        Accounts.update_notification_preferences(user, %{
          "types" => %{"marketing" => false}
        })

      assert {:ok, :skipped} =
               Notifications.send_marketing_email(user, %{
                 subject: "Big sale!",
                 body: "Check out our deals"
               })
    end

    test "send_event_reminder_email is skipped when events type is disabled" do
      user = user_fixture()

      {:ok, user} =
        Accounts.update_notification_preferences(user, %{
          "types" => %{"events" => false}
        })

      assert {:ok, :skipped} =
               Notifications.send_event_reminder_email(user, %{
                 id: Ecto.UUID.generate(),
                 title: "Summer Festival"
               })
    end

    test "transactional emails bypass preference checks" do
      user = user_fixture()
      {:ok, user} = Accounts.update_notification_preferences(user, %{"email" => false})

      # Password reset must always be sent
      assert {:ok, _job} = Notifications.send_password_reset_email(user.email, "reset_token_123")

      # Account deletion confirmation must always be sent
      assert {:ok, _job} = Notifications.send_account_deletion_email(user)
    end
  end
end
