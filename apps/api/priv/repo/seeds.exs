# Development seed script for ZENY platform.
#
# Creates sample data for local development and testing.
# This script is idempotent — safe to run multiple times.
#
# Usage:
#   mix run priv/repo/seeds.exs
#   mix ecto.setup  (runs this automatically)
#
# Or via the WSL helper:
#   bash run_in_api.sh mix run priv/repo/seeds.exs
#
# Requirements: 33.1, 33.2, 33.3, 33.4, 33.5, 33.6
#
# WARNING: This script must NOT run in production (Requirement 33.7).

if Mix.env() == :prod do
  IO.puts("""
  ⚠️  Development seeds cannot run in production.
  Use priv/repo/seeds/production.exs for production seeding:

    MIX_ENV=prod mix run priv/repo/seeds/production.exs
  """)

  System.halt(1)
end

alias Zeny.Accounts
alias Zeny.Accounts.User
alias Zeny.Companies
alias Zeny.Events
alias Zeny.Repo
alias Zeny.Venues

import Ecto.Query

require Logger

# ---------------------------------------------------------------------------
# Helper functions
# ---------------------------------------------------------------------------

defmodule Seeds.Helpers do
  @moduledoc false

  def find_or_create_user(email, attrs) do
    case Repo.get_by(User, email: email) do
      nil ->
        {:ok, user} = Accounts.register_user(attrs)
        user

      user ->
        user
    end
  end
end

# ---------------------------------------------------------------------------
# Users (Requirement 33.2)
# ---------------------------------------------------------------------------

Logger.info("Seeding users...")

admin = Seeds.Helpers.find_or_create_user("admin@zeny.es", %{
  email: "admin@zeny.es",
  username: "admin",
  password: "Password1!"
})

# Promote to SUPERADMIN
if admin.global_role != "SUPERADMIN" do
  admin
  |> Ecto.Changeset.change(%{global_role: "SUPERADMIN", verified_at: DateTime.utc_now() |> DateTime.truncate(:second)})
  |> Repo.update!()
end

support = Seeds.Helpers.find_or_create_user("support@zeny.es", %{
  email: "support@zeny.es",
  username: "support",
  password: "Password1!"
})

if support.global_role != "SUPPORT" do
  support
  |> Ecto.Changeset.change(%{global_role: "SUPPORT", verified_at: DateTime.utc_now() |> DateTime.truncate(:second)})
  |> Repo.update!()
end

manager = Seeds.Helpers.find_or_create_user("manager@example.com", %{
  email: "manager@example.com",
  username: "manager1",
  password: "Password1!"
})

user = Seeds.Helpers.find_or_create_user("user@example.com", %{
  email: "user@example.com",
  username: "testuser",
  password: "Password1!"
})

Logger.info("Users seeded: admin, support, manager, user")

# ---------------------------------------------------------------------------
# Companies (Requirement 33.3)
# ---------------------------------------------------------------------------

Logger.info("Seeding companies...")

{:ok, %{company: company1}} =
  case Companies.list_user_companies(manager.id) do
    [company | _] -> {:ok, %{company: company}}
    [] -> Companies.create_company(manager.id, %{name: "Live Events Madrid", contact_email: "info@liveevents.es"})
  end

{:ok, %{company: company2}} =
  case length(Companies.list_user_companies(admin.id)) > 0 do
    true ->
      [company | _] = Companies.list_user_companies(admin.id)
      {:ok, %{company: company}}
    false ->
      Companies.create_company(admin.id, %{name: "Festival Corp", contact_email: "info@festivalcorp.es"})
  end

Logger.info("Companies seeded: #{company1.name}, #{company2.name}")

# ---------------------------------------------------------------------------
# Venues (Requirement 33.4)
# ---------------------------------------------------------------------------

Logger.info("Seeding venues...")

# Venues require a company_id, so we create them under company1
venue_count =
  Repo.one(from v in Zeny.Venues.Venue, where: v.company_id == ^company1.id, select: count(v.id))

if venue_count == 0 do
  now = DateTime.utc_now() |> DateTime.truncate(:second)

  {:ok, _} =
    %Zeny.Venues.Venue{}
    |> Zeny.Venues.Venue.creation_changeset(%{
      company_id: company1.id,
      name: "WiZink Center",
      address: "Av. Felipe II, s/n, 28009 Madrid",
      capacity: 17_000,
      layout_type: "general_admission"
    })
    |> Repo.insert()

  {:ok, _} =
    %Zeny.Venues.Venue{}
    |> Zeny.Venues.Venue.creation_changeset(%{
      company_id: company1.id,
      name: "Sala Riviera",
      address: "Paseo Bajo de la Virgen del Puerto, s/n, 28005 Madrid",
      capacity: 2_500,
      layout_type: "general_admission"
    })
    |> Repo.insert()

  {:ok, _} =
    %Zeny.Venues.Venue{}
    |> Zeny.Venues.Venue.creation_changeset(%{
      company_id: company2.id,
      name: "Palau Sant Jordi",
      address: "Passeig Olímpic, 5-7, 08038 Barcelona",
      capacity: 24_000,
      layout_type: "seated"
    })
    |> Repo.insert()

  Logger.info("Venues seeded: WiZink Center, Sala Riviera, Palau Sant Jordi")
else
  Logger.info("Venues already exist for company. Skipping.")
end

# ---------------------------------------------------------------------------
# Events (Requirement 33.5)
# ---------------------------------------------------------------------------

Logger.info("Seeding events...")

existing_events = Events.list_events(company_id: company1.id, limit: 1)

if existing_events == [] do
  base_date = DateTime.utc_now() |> DateTime.add(7 * 24 * 3600, :second) |> DateTime.truncate(:second)

  # Draft event
  {:ok, _} = Events.create_event(manager, company1.id, %{
    title: "Summer Music Festival 2025",
    description: "The biggest summer music festival in Madrid",
    category: "music",
    tags: ["festival", "summer", "outdoor"],
    start_date: base_date,
    end_date: DateTime.add(base_date, 8 * 3600, :second),
    timezone: "Europe/Madrid"
  })

  # Published event
  {:ok, event2} = Events.create_event(manager, company1.id, %{
    title: "Tech Conference Madrid",
    description: "Annual technology conference",
    category: "tech",
    tags: ["technology", "conference", "networking"],
    start_date: DateTime.add(base_date, 14 * 24 * 3600, :second),
    end_date: DateTime.add(base_date, 14 * 24 * 3600 + 6 * 3600, :second),
    timezone: "Europe/Madrid"
  })

  Events.publish_event(manager, event2.id)

  # Archived event
  {:ok, event3} = Events.create_event(manager, company1.id, %{
    title: "Comedy Night (Past)",
    description: "Stand-up comedy showcase",
    category: "comedy",
    tags: ["comedy", "standup"],
    start_date: DateTime.add(base_date, -30 * 24 * 3600, :second),
    end_date: DateTime.add(base_date, -30 * 24 * 3600 + 3 * 3600, :second),
    timezone: "Europe/Madrid"
  })

  Events.publish_event(manager, event3.id)
  Events.archive_event(manager, event3.id)

  Logger.info("Events seeded: draft, published, and archived")
else
  Logger.info("Events already exist for company. Skipping.")
end

Logger.info("""

✅ Development seeding complete!

Credentials:
  SUPERADMIN: admin@zeny.es / Password1!
  SUPPORT:    support@zeny.es / Password1!
  MANAGER:    manager@example.com / Password1!
  USER:       user@example.com / Password1!
""")
