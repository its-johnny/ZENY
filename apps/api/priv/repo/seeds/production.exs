# Production seed script for ZENY platform.
#
# Creates the initial SUPERADMIN account and system configuration.
# This script is idempotent — safe to run multiple times.
#
# Usage:
#   MIX_ENV=prod mix run priv/repo/seeds/production.exs
#
# Or via the WSL helper:
#   bash run_in_api.sh MIX_ENV=prod mix run priv/repo/seeds/production.exs
#
# Requirements: 33.6, 33.7
#
# IMPORTANT: This script does NOT create test data.
# Test/development data belongs in priv/repo/seeds.exs (dev only).

alias Zeny.Accounts.User
alias Zeny.Repo

require Logger

# ---------------------------------------------------------------------------
# SUPERADMIN account
# ---------------------------------------------------------------------------

superadmin_email = System.get_env("SUPERADMIN_EMAIL") || "admin@zeny.es"
superadmin_username = System.get_env("SUPERADMIN_USERNAME") || "superadmin"

# Password MUST be set via environment variable in production.
# The script will fail if no password is provided to prevent insecure defaults.
superadmin_password =
  System.get_env("SUPERADMIN_PASSWORD") ||
    raise """
    SUPERADMIN_PASSWORD environment variable is required for production seeding.

    Set it before running this script:
      export SUPERADMIN_PASSWORD="your-secure-password-here"

    The password must be at least 8 characters with uppercase, lowercase, and numbers.
    """

# Check if SUPERADMIN already exists (idempotent)
case Repo.get_by(User, email: superadmin_email) do
  nil ->
    Logger.info("Creating SUPERADMIN account: #{superadmin_email}")

    now = DateTime.utc_now() |> DateTime.truncate(:second)

    {:ok, _user} =
      %User{}
      |> User.registration_changeset(%{
        email: superadmin_email,
        username: superadmin_username,
        password: superadmin_password
      })
      |> Ecto.Changeset.put_change(:global_role, "SUPERADMIN")
      |> Ecto.Changeset.put_change(:verified_at, now)
      |> Repo.insert()

    Logger.info("SUPERADMIN account created successfully.")

  %User{global_role: "SUPERADMIN"} ->
    Logger.info("SUPERADMIN account already exists. Skipping.")

  %User{} = user ->
    Logger.info("User #{superadmin_email} exists but is not SUPERADMIN. Promoting.")

    user
    |> Ecto.Changeset.change(%{global_role: "SUPERADMIN"})
    |> Repo.update!()

    Logger.info("User promoted to SUPERADMIN.")
end

# ---------------------------------------------------------------------------
# System configuration
# ---------------------------------------------------------------------------
# Future system-level configuration seeds can be added here.
# Examples: default rate limits, feature flags, system settings.
#
# Currently no additional system configuration tables exist.
# This section is a placeholder for Phase 12+ additions.

Logger.info("Production seeding complete.")
