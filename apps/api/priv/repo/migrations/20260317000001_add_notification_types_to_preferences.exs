defmodule Zeny.Repo.Migrations.AddNotificationTypesToPreferences do
  use Ecto.Migration

  @moduledoc """
  Extends notification_preferences JSONB to include per-type preferences.

  Migrates existing records from:
    {"email": true, "push": true, "sms": false}

  To the richer structure:
    {
      "email": true,
      "push": true,
      "sms": false,
      "types": {
        "account": true,
        "events": true,
        "marketing": false
      }
    }

  Requirements: 62.1, 62.2, 62.3
  """

  def up do
    # Update the column default to include notification types
    execute("""
    ALTER TABLE users
      ALTER COLUMN notification_preferences
      SET DEFAULT '{"email": true, "push": true, "sms": false, "types": {"account": true, "events": true, "marketing": false}}'::jsonb
    """)

    # Backfill existing rows that don't yet have the "types" key
    execute("""
    UPDATE users
    SET notification_preferences = notification_preferences || '{"types": {"account": true, "events": true, "marketing": false}}'::jsonb
    WHERE NOT (notification_preferences ? 'types')
    """)
  end

  def down do
    # Restore the original default
    execute("""
    ALTER TABLE users
      ALTER COLUMN notification_preferences
      SET DEFAULT '{"email": true, "push": true, "sms": false}'::jsonb
    """)

    # Remove the "types" key from all rows
    execute("""
    UPDATE users
    SET notification_preferences = notification_preferences - 'types'
    """)
  end
end
