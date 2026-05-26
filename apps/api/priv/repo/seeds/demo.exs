# Demo seed script for ZENY platform — TFG presentation.
#
# Creates visually impressive demo data with realistic Spanish content.
# This script is idempotent — safe to run multiple times.
#
# Usage:
#   mix run priv/repo/seeds/demo.exs
#
# Or via the WSL helper:
#   bash run_in_api.sh mix run priv/repo/seeds/demo.exs
#
# Requirements: 33.1, 33.2, 33.3, 33.4, 33.5, 110.1
#
# WARNING: This script must NOT run in production.

if Mix.env() == :prod do
  IO.puts("⚠️  Demo seeds cannot run in production.")
  System.halt(1)
end

alias Zeny.Accounts.User
alias Zeny.Accounts.UserCompanyRole
alias Zeny.Companies
alias Zeny.Companies.Company
alias Zeny.Events
alias Zeny.Events.Event
alias Zeny.Repo
alias Zeny.Tickets.Order
alias Zeny.Tickets.ScannerToken
alias Zeny.Tickets.Ticket
alias Zeny.Tickets.TicketType
alias Zeny.Venues.Venue

import Ecto.Query

require Logger

Logger.info("🎭 Starting ZENY demo seeding...")

# ---------------------------------------------------------------------------
# Helper functions
# ---------------------------------------------------------------------------

defmodule Demo.Helpers do
  @moduledoc false

  alias Zeny.Accounts.User
  alias Zeny.Repo

  def migrate_legacy_zeny_app_accounts do
    legacy_emails = %{
      "admin@zeny.app" => "admin@zeny.es",
      "soporte@zeny.app" => "soporte@zeny.es"
    }

    Enum.each(legacy_emails, fn {old_email, new_email} ->
      case Repo.get_by(User, email: old_email) do
        nil ->
          :ok

        legacy_user ->
          case Repo.get_by(User, email: new_email) do
            nil ->
              legacy_user
              |> Ecto.Changeset.change(%{email: new_email})
              |> Repo.update!()

            _existing ->
              Repo.delete!(legacy_user)
          end
      end
    end)
  end

  def sync_demo_password(user, password) do
    user
    |> User.password_changeset(%{password: password})
    |> Repo.update!()
  end

  def seed_user(email, attrs, password) do
    email
    |> find_or_create_user(attrs)
    |> sync_demo_password(password)
  end

  def find_or_create_user(email, attrs) do
    case Repo.get_by(User, email: email) do
      nil ->
        {:ok, user} = Zeny.Accounts.register_user(attrs)
        user

      user ->
        user
    end
  end

  def set_role(user, role) do
    if user.global_role != role do
      user
      |> Ecto.Changeset.change(%{
        global_role: role,
        verified_at: DateTime.utc_now() |> DateTime.truncate(:second)
      })
      |> Repo.update!()
    else
      user
    end
  end

  def set_avatar(user, avatar_url) do
    if is_nil(user.avatar_url) do
      user
      |> Ecto.Changeset.change(%{avatar_url: avatar_url})
      |> Repo.update!()
    else
      user
    end
  end
end

Demo.Helpers.migrate_legacy_zeny_app_accounts()

# ---------------------------------------------------------------------------
# 1. Users (Requirement 33.2)
# ---------------------------------------------------------------------------

Logger.info("👤 Seeding demo users...")

admin_pw = "Admin123!"
manager_pw = "Manager123!"
user_pw = "User123!"

# SUPERADMIN (@zeny.es)
admin =
  Demo.Helpers.seed_user("admin@zeny.es", %{
    email: "admin@zeny.es",
    username: "admin_zeny",
    password: admin_pw
  }, admin_pw)

admin = Demo.Helpers.set_role(admin, "SUPERADMIN")
Demo.Helpers.set_avatar(admin, "https://ui-avatars.com/api/?name=Admin+ZENY&background=7B2FBE&color=fff&size=200")

# SUPPORT
support =
  Demo.Helpers.seed_user("soporte@zeny.es", %{
    email: "soporte@zeny.es",
    username: "soporte_zeny",
    password: admin_pw
  }, admin_pw)

support = Demo.Helpers.set_role(support, "SUPPORT")
Demo.Helpers.set_avatar(support, "https://ui-avatars.com/api/?name=Soporte+ZENY&background=C026D3&color=fff&size=200")

# Company Admins (Admin123!)
carlos =
  Demo.Helpers.seed_user("carlos.garcia@nochesdeverano.es", %{
    email: "carlos.garcia@nochesdeverano.es",
    username: "carlos_garcia",
    password: admin_pw
  }, admin_pw)

Demo.Helpers.set_avatar(carlos, "https://ui-avatars.com/api/?name=Carlos+García&background=1E40AF&color=fff&size=200")

elena =
  Demo.Helpers.seed_user("elena.martinez@teatrolopevega.es", %{
    email: "elena.martinez@teatrolopevega.es",
    username: "elena_martinez",
    password: admin_pw
  }, admin_pw)

Demo.Helpers.set_avatar(elena, "https://ui-avatars.com/api/?name=Elena+Martínez&background=DC2626&color=fff&size=200")

miguel =
  Demo.Helpers.seed_user("miguel.lopez@madridsports.es", %{
    email: "miguel.lopez@madridsports.es",
    username: "miguel_lopez",
    password: admin_pw
  }, admin_pw)

Demo.Helpers.set_avatar(miguel, "https://ui-avatars.com/api/?name=Miguel+López&background=059669&color=fff&size=200")

lucia =
  Demo.Helpers.seed_user("lucia.fernandez@neonclub.es", %{
    email: "lucia.fernandez@neonclub.es",
    username: "lucia_fernandez",
    password: admin_pw
  }, admin_pw)

Demo.Helpers.set_avatar(lucia, "https://ui-avatars.com/api/?name=Lucía+Fernández&background=E040FB&color=fff&size=200")

# Managers (Manager123!)
pablo =
  Demo.Helpers.seed_user("pablo.ruiz@nochesdeverano.es", %{
    email: "pablo.ruiz@nochesdeverano.es",
    username: "pablo_ruiz",
    password: manager_pw
  }, manager_pw)

Demo.Helpers.set_avatar(pablo, "https://ui-avatars.com/api/?name=Pablo+Ruiz&background=6366F1&color=fff&size=200")

ana =
  Demo.Helpers.seed_user("ana.sanchez@teatrolopevega.es", %{
    email: "ana.sanchez@teatrolopevega.es",
    username: "ana_sanchez",
    password: manager_pw
  }, manager_pw)

Demo.Helpers.set_avatar(ana, "https://ui-avatars.com/api/?name=Ana+Sánchez&background=F59E0B&color=fff&size=200")

manager_es =
  Demo.Helpers.seed_user("manager@zeny.es", %{
    email: "manager@zeny.es",
    username: "manager_zeny",
    password: manager_pw
  }, manager_pw)

Demo.Helpers.set_avatar(manager_es, "https://ui-avatars.com/api/?name=Manager+ZENY&background=6366F1&color=fff&size=200")

# Regular users (User123!)
javier =
  Demo.Helpers.seed_user("javier.moreno@gmail.com", %{
    email: "javier.moreno@gmail.com",
    username: "javier_moreno",
    password: user_pw
  }, user_pw)

Demo.Helpers.set_avatar(javier, "https://ui-avatars.com/api/?name=Javier+Moreno&background=64748B&color=fff&size=200")

sofia =
  Demo.Helpers.seed_user("sofia.diaz@outlook.es", %{
    email: "sofia.diaz@outlook.es",
    username: "sofia_diaz",
    password: user_pw
  }, user_pw)

Demo.Helpers.set_avatar(sofia, "https://ui-avatars.com/api/?name=Sofía+Díaz&background=EC4899&color=fff&size=200")

david =
  Demo.Helpers.seed_user("david.hernandez@yahoo.es", %{
    email: "david.hernandez@yahoo.es",
    username: "david_hernandez",
    password: user_pw
  }, user_pw)

Demo.Helpers.set_avatar(david, "https://ui-avatars.com/api/?name=David+Hernández&background=14B8A6&color=fff&size=200")

user_es =
  Demo.Helpers.seed_user("user@zeny.es", %{
    email: "user@zeny.es",
    username: "user_zeny",
    password: user_pw
  }, user_pw)

Demo.Helpers.set_avatar(user_es, "https://ui-avatars.com/api/?name=Usuario+ZENY&background=64748B&color=fff&size=200")

Logger.info("  ✓ 12 demo users (passwords: Admin123! / Manager123! / User123!)")


# ---------------------------------------------------------------------------
# 2. Companies (Requirement 33.3)
# ---------------------------------------------------------------------------

Logger.info("🏢 Seeding demo companies...")

now = DateTime.utc_now() |> DateTime.truncate(:second)

# Helper to find or create company and set logo
find_or_create_company = fn(creator_id, name, attrs, logo_url) ->
  case Repo.one(from c in Company, where: c.name == ^name, limit: 1) do
    nil ->
      {:ok, %{company: company}} = Companies.create_company(creator_id, attrs)
      # Set logo_url directly (bypasses S3 upload for demo)
      company
      |> Ecto.Changeset.change(%{logo_url: logo_url})
      |> Repo.update!()

    company ->
      company
  end
end

company_noches = find_or_create_company.(carlos.id, "Noches de Verano Producciones", %{
  name: "Noches de Verano Producciones",
  contact_email: "info@nochesdeverano.es",
  description: "Productora líder en festivales de música al aire libre en Madrid. Más de 10 años creando experiencias musicales inolvidables bajo las estrellas.",
  website: "https://nochesdeverano.es"
}, "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=200&h=200&fit=crop")

company_teatro = find_or_create_company.(elena.id, "Teatro Lope de Vega", %{
  name: "Teatro Lope de Vega",
  contact_email: "taquilla@teatrolopevega.es",
  description: "Centro cultural de referencia en el barrio de las Letras. Programación de teatro clásico, contemporáneo, danza y espectáculos familiares desde 1949.",
  website: "https://teatrolopevega.es"
}, "https://images.unsplash.com/photo-1503095396549-807759245b35?w=200&h=200&fit=crop")

company_sports = find_or_create_company.(miguel.id, "Madrid Sports Events", %{
  name: "Madrid Sports Events",
  contact_email: "eventos@madridsports.es",
  description: "Organización de eventos deportivos de primer nivel: maratones, torneos, exhibiciones y experiencias deportivas para todos los públicos.",
  website: "https://madridsports.es"
}, "https://images.unsplash.com/photo-1461896836934-bd45ba8fcf9b?w=200&h=200&fit=crop")

company_neon = find_or_create_company.(lucia.id, "Neon Club Madrid", %{
  name: "Neon Club Madrid",
  contact_email: "bookings@neonclub.es",
  description: "El club de música electrónica más vanguardista de Madrid. Techno, house, drum & bass y las mejores sesiones de DJs internacionales.",
  website: "https://neonclub.es"
}, "https://images.unsplash.com/photo-1571266028243-e4733b0f0bb0?w=200&h=200&fit=crop")

Logger.info("  ✓ 4 companies created")


# ---------------------------------------------------------------------------
# 3. Company Roles (Requirement 33.3)
# ---------------------------------------------------------------------------

Logger.info("🔑 Assigning company roles...")

assign_role_if_missing = fn(user_id, company_id, role) ->
  case Repo.get_by(UserCompanyRole, user_id: user_id, company_id: company_id) do
    nil ->
      %UserCompanyRole{}
      |> UserCompanyRole.changeset(%{
        user_id: user_id,
        company_id: company_id,
        role: role,
        created_at: now
      })
      |> Repo.insert!(on_conflict: :nothing)

    _existing ->
      :ok
  end
end

# Pablo is MANAGER at Noches de Verano
assign_role_if_missing.(pablo.id, company_noches.id, "MANAGER")

# Ana is MANAGER at Teatro Lope de Vega
assign_role_if_missing.(ana.id, company_teatro.id, "MANAGER")

# Memorable manager account for TFG demo (FEST01 festival)
assign_role_if_missing.(manager_es.id, company_noches.id, "MANAGER")

Logger.info("  ✓ Company roles assigned")


# ---------------------------------------------------------------------------
# 4. Venues (Requirement 33.4)
# ---------------------------------------------------------------------------

Logger.info("📍 Seeding demo venues...")

find_or_create_venue = fn(company_id, name, attrs) ->
  case Repo.one(from v in Venue, where: v.company_id == ^company_id and v.name == ^name, limit: 1) do
    nil ->
      {:ok, venue} =
        %Venue{}
        |> Venue.creation_changeset(Map.put(attrs, :company_id, company_id))
        |> Repo.insert()
      venue

    venue ->
      venue
  end
end

# Large outdoor venue — festival grounds
venue_parque = find_or_create_venue.(company_noches.id, "Parque Tierno Galván — Recinto Ferial", %{
  name: "Parque Tierno Galván — Recinto Ferial",
  address: "Parque Enrique Tierno Galván, 28045 Madrid",
  capacity: 15_000,
  layout_type: "general_admission",
  latitude: Decimal.new("40.3925"),
  longitude: Decimal.new("-3.6934")
})

# Theater
venue_teatro = find_or_create_venue.(company_teatro.id, "Sala Principal — Teatro Lope de Vega", %{
  name: "Sala Principal — Teatro Lope de Vega",
  address: "Calle del Príncipe, 14, 28012 Madrid",
  capacity: 680,
  layout_type: "seated",
  latitude: Decimal.new("40.4155"),
  longitude: Decimal.new("-3.7005")
})

# Small theater room
venue_sala_pequena = find_or_create_venue.(company_teatro.id, "Sala Pequeña — Teatro Lope de Vega", %{
  name: "Sala Pequeña — Teatro Lope de Vega",
  address: "Calle del Príncipe, 14, 28012 Madrid",
  capacity: 180,
  layout_type: "seated",
  latitude: Decimal.new("40.4155"),
  longitude: Decimal.new("-3.7005")
})

# Sports arena
venue_wizink = find_or_create_venue.(company_sports.id, "WiZink Center", %{
  name: "WiZink Center",
  address: "Av. Felipe II, s/n, 28009 Madrid",
  capacity: 17_000,
  layout_type: "seated",
  latitude: Decimal.new("40.4218"),
  longitude: Decimal.new("-3.6627")
})

# Running route
venue_retiro = find_or_create_venue.(company_sports.id, "Parque del Retiro — Circuito", %{
  name: "Parque del Retiro — Circuito",
  address: "Parque del Retiro, 28009 Madrid",
  capacity: 8_000,
  layout_type: "general_admission",
  latitude: Decimal.new("40.4153"),
  longitude: Decimal.new("-3.6845")
})

# Nightclub
venue_neon = find_or_create_venue.(company_neon.id, "Neon Club — Sala Principal", %{
  name: "Neon Club — Sala Principal",
  address: "Calle de Atocha, 125, 28012 Madrid",
  capacity: 450,
  layout_type: "general_admission",
  latitude: Decimal.new("40.4078"),
  longitude: Decimal.new("-3.6932")
})

# Small concert hall
venue_siroco = find_or_create_venue.(company_noches.id, "Sala Siroco", %{
  name: "Sala Siroco",
  address: "Calle de San Dimas, 3, 28015 Madrid",
  capacity: 200,
  layout_type: "general_admission",
  latitude: Decimal.new("40.4267"),
  longitude: Decimal.new("-3.7078")
})

Logger.info("  ✓ 7 venues created")


# ---------------------------------------------------------------------------
# 5. Events (Requirement 33.5)
# ---------------------------------------------------------------------------

Logger.info("🎫 Seeding demo events...")

# Date helpers
today = DateTime.utc_now() |> DateTime.truncate(:second)

# Returns a DateTime N days from now at the specified hour:minute (UTC)
at_time = fn(days_offset, hour, minute) ->
  today
  |> DateTime.add(days_offset * 86_400, :second)
  |> Map.put(:hour, hour)
  |> Map.put(:minute, minute)
  |> Map.put(:second, 0)
end

# Helper to create event if it doesn't exist
find_or_create_event = fn(user, company_id, title, attrs) ->
  case Repo.one(from e in Event, where: e.company_id == ^company_id and e.title == ^title, limit: 1) do
    nil ->
      {:ok, event} = Events.create_event(user, company_id, attrs)
      event

    event ->
      event
  end
end

# ─── PUBLISHED EVENTS (future dates) ─────────────────────────────────────────

# 1. Music festival
e1 = find_or_create_event.(carlos, company_noches.id, "Noches de Verano Festival 2025", %{
  title: "Noches de Verano Festival 2025",
  description: "La quinta edición de nuestro festival insignia. Tres días de música en directo con artistas nacionales e internacionales. Escenarios al aire libre, food trucks gourmet y zonas chill-out bajo las estrellas de Madrid.",
  category: "music",
  tags: ["festival", "verano", "aire libre", "indie", "electrónica"],
  start_date: at_time.(21, 18, 0),
  end_date: at_time.(23, 4, 0),
  venue_id: venue_parque.id,
  timezone: "Europe/Madrid"
})

# 2. Theater play
e2 = find_or_create_event.(elena, company_teatro.id, "La Casa de Bernarda Alba", %{
  title: "La Casa de Bernarda Alba",
  description: "La obra maestra de Federico García Lorca cobra vida en una producción contemporánea que respeta la esencia del texto original. Dirección de Marta Velasco. Duración: 2h 15min con intermedio.",
  category: "arts",
  tags: ["teatro", "clásico", "lorca", "drama"],
  start_date: at_time.(7, 20, 30),
  end_date: at_time.(7, 22, 45),
  venue_id: venue_teatro.id,
  timezone: "Europe/Madrid"
})

# 3. Marathon
e3 = find_or_create_event.(miguel, company_sports.id, "Media Maratón de Madrid 2025", %{
  title: "Media Maratón de Madrid 2025",
  description: "21 km por las calles más emblemáticas de la capital. Salida desde el Retiro, pasando por la Puerta de Alcalá, Gran Vía y Palacio Real. Categorías: élite, popular y silla de ruedas.",
  category: "sports",
  tags: ["running", "maratón", "deporte", "popular"],
  start_date: at_time.(35, 8, 0),
  end_date: at_time.(35, 14, 0),
  venue_id: venue_retiro.id,
  timezone: "Europe/Madrid"
})

# 4. Techno night
e4 = find_or_create_event.(lucia, company_neon.id, "NEON Sessions: Amelie Lens", %{
  title: "NEON Sessions: Amelie Lens",
  description: "La reina del techno belga aterriza en Madrid para una sesión exclusiva de 4 horas. Warm-up por residentes NEON. Sistema de sonido Funktion-One. Aforo limitado.",
  category: "music",
  tags: ["techno", "electrónica", "dj", "club"],
  start_date: at_time.(14, 23, 59),
  end_date: at_time.(15, 7, 0),
  venue_id: venue_neon.id,
  timezone: "Europe/Madrid"
})

# 5. Comedy show
e5 = find_or_create_event.(elena, company_teatro.id, "Noche de Comedia: Stand-Up Madrid", %{
  title: "Noche de Comedia: Stand-Up Madrid",
  description: "Los mejores cómicos del circuito madrileño en una noche de risas sin parar. 5 monologuistas, 15 minutos cada uno. Presentado por Berto Romero.",
  category: "comedy",
  tags: ["comedia", "monólogos", "stand-up", "humor"],
  start_date: at_time.(10, 21, 0),
  end_date: at_time.(10, 23, 30),
  venue_id: venue_sala_pequena.id,
  timezone: "Europe/Madrid"
})

# 6. Basketball game
e6 = find_or_create_event.(miguel, company_sports.id, "Real Madrid vs FC Barcelona — ACB", %{
  title: "Real Madrid vs FC Barcelona — ACB",
  description: "El Clásico del baloncesto español. Jornada 28 de la Liga Endesa. Ambiente garantizado en el WiZink Center. Puertas abren 1h antes del partido.",
  category: "sports",
  tags: ["baloncesto", "acb", "clásico", "liga endesa"],
  start_date: at_time.(18, 20, 45),
  end_date: at_time.(18, 23, 0),
  venue_id: venue_wizink.id,
  timezone: "Europe/Madrid"
})

# 7. Indie concert
e7 = find_or_create_event.(carlos, company_noches.id, "Vetusta Morla — Gira Despegue", %{
  title: "Vetusta Morla — Gira Despegue",
  description: "Vetusta Morla presenta su nuevo álbum en una noche íntima en la Sala Siroco. Formato acústico con invitados especiales. Entradas numeradas.",
  category: "music",
  tags: ["indie", "rock", "concierto", "acústico"],
  start_date: at_time.(25, 21, 0),
  end_date: at_time.(25, 23, 30),
  venue_id: venue_siroco.id,
  timezone: "Europe/Madrid"
})

# 8. Dance show
e8 = find_or_create_event.(elena, company_teatro.id, "Flamenco Puro: Sara Baras", %{
  title: "Flamenco Puro: Sara Baras",
  description: "Sara Baras regresa a Madrid con su espectáculo más personal. Guitarra flamenca en directo, cante jondo y una puesta en escena que fusiona tradición y modernidad.",
  category: "arts",
  tags: ["flamenco", "danza", "espectáculo", "sara baras"],
  start_date: at_time.(30, 20, 0),
  end_date: at_time.(30, 22, 0),
  venue_id: venue_teatro.id,
  timezone: "Europe/Madrid"
})

# 9. House music night
e9 = find_or_create_event.(lucia, company_neon.id, "Deep House Sundays: Solomun", %{
  title: "Deep House Sundays: Solomun",
  description: "Solomun cierra su gira europea en NEON Club. Sesión de 5 horas de deep house y melodic techno. Terraza abierta con vistas a la ciudad.",
  category: "music",
  tags: ["house", "deep house", "dj", "domingo"],
  start_date: at_time.(28, 22, 0),
  end_date: at_time.(29, 5, 0),
  venue_id: venue_neon.id,
  timezone: "Europe/Madrid"
})

# 10. Padel tournament
e10 = find_or_create_event.(miguel, company_sports.id, "Open de Pádel Madrid 2025", %{
  title: "Open de Pádel Madrid 2025",
  description: "Torneo abierto de pádel con categorías amateur y semi-profesional. Fase de grupos + eliminatorias. Premios en metálico y material deportivo.",
  category: "sports",
  tags: ["pádel", "torneo", "deporte", "amateur"],
  start_date: at_time.(42, 9, 0),
  end_date: at_time.(43, 20, 0),
  venue_id: venue_retiro.id,
  timezone: "Europe/Madrid"
})

# 11. Children's theater
e11 = find_or_create_event.(elena, company_teatro.id, "El Principito — Teatro Familiar", %{
  title: "El Principito — Teatro Familiar",
  description: "Adaptación teatral del clásico de Saint-Exupéry para toda la familia. Marionetas, música en directo y efectos visuales. Recomendado a partir de 5 años. Duración: 1h 15min.",
  category: "arts",
  tags: ["teatro", "familiar", "infantil", "marionetas"],
  start_date: at_time.(12, 17, 0),
  end_date: at_time.(12, 18, 15),
  venue_id: venue_teatro.id,
  timezone: "Europe/Madrid"
})

# 12. Electronic festival
e12 = find_or_create_event.(lucia, company_neon.id, "NEON Fest — Open Air Edition", %{
  title: "NEON Fest — Open Air Edition",
  description: "12 horas de música electrónica al aire libre. 3 escenarios, 20 artistas, food market y zona de arte urbano. Line-up: Charlotte de Witte, Maceo Plex, Nina Kraviz y más.",
  category: "music",
  tags: ["festival", "electrónica", "techno", "aire libre"],
  start_date: at_time.(50, 14, 0),
  end_date: at_time.(51, 2, 0),
  venue_id: venue_parque.id,
  timezone: "Europe/Madrid"
})

Logger.info("  ✓ 12 published events created")


# ─── DRAFT EVENTS ─────────────────────────────────────────────────────────────

# 13. Draft — upcoming concert (not yet announced)
_e13 = find_or_create_event.(carlos, company_noches.id, "Rosalía — Motomami World Tour (Madrid)", %{
  title: "Rosalía — Motomami World Tour (Madrid)",
  description: "BORRADOR — Pendiente de confirmar fecha y condiciones con management. Posible WiZink Center o recinto ferial. Capacidad estimada: 15.000.",
  category: "music",
  tags: ["pop", "flamenco", "rosalía", "gira"],
  start_date: at_time.(60, 21, 0),
  end_date: at_time.(60, 23, 30),
  venue_id: venue_parque.id,
  timezone: "Europe/Madrid"
})

# 14. Draft — comedy festival
_e14 = find_or_create_event.(elena, company_teatro.id, "Festival de Humor de Madrid 2025", %{
  title: "Festival de Humor de Madrid 2025",
  description: "BORRADOR — Festival de 3 días con los mejores cómicos nacionales. Pendiente confirmar line-up completo y patrocinadores.",
  category: "comedy",
  tags: ["comedia", "festival", "humor", "monólogos"],
  start_date: at_time.(75, 19, 0),
  end_date: at_time.(77, 0, 0),
  venue_id: venue_teatro.id,
  timezone: "Europe/Madrid"
})

# 15. Draft — sports event
_e15 = find_or_create_event.(miguel, company_sports.id, "Spartan Race Madrid 2025", %{
  title: "Spartan Race Madrid 2025",
  description: "BORRADOR — Carrera de obstáculos en el Parque del Retiro. Categorías Sprint (5km), Super (10km) y Beast (21km). Pendiente permisos municipales.",
  category: "sports",
  tags: ["spartan", "obstáculos", "running", "aventura"],
  start_date: at_time.(80, 7, 0),
  end_date: at_time.(80, 18, 0),
  venue_id: venue_retiro.id,
  timezone: "Europe/Madrid"
})

Logger.info("  ✓ 3 draft events created")

# ─── ARCHIVED EVENTS (past dates) ────────────────────────────────────────────

# 16. Archived — past concert
e16 = find_or_create_event.(carlos, company_noches.id, "Noches de Verano Festival 2024", %{
  title: "Noches de Verano Festival 2024",
  description: "La cuarta edición del festival fue un éxito rotundo con más de 12.000 asistentes. Artistas destacados: Izal, Love of Lesbian, Rigoberta Bandini.",
  category: "music",
  tags: ["festival", "verano", "2024", "indie"],
  start_date: at_time.(-90, 18, 0),
  end_date: at_time.(-88, 4, 0),
  venue_id: venue_parque.id,
  timezone: "Europe/Madrid"
})

# 17. Archived — past theater
e17 = find_or_create_event.(elena, company_teatro.id, "Hamlet — Temporada 2024", %{
  title: "Hamlet — Temporada 2024",
  description: "Producción aclamada por la crítica. 45 funciones con lleno absoluto. Premio MAX al mejor espectáculo teatral 2024.",
  category: "arts",
  tags: ["teatro", "shakespeare", "clásico", "hamlet"],
  start_date: at_time.(-60, 20, 0),
  end_date: at_time.(-60, 22, 30),
  venue_id: venue_teatro.id,
  timezone: "Europe/Madrid"
})

# 18. Archived — past sports
e18 = find_or_create_event.(miguel, company_sports.id, "Maratón de Madrid 2024", %{
  title: "Maratón de Madrid 2024",
  description: "42.195 metros por las calles de Madrid. Récord de participación con 35.000 corredores inscritos. Ganador masculino: 2h08min.",
  category: "sports",
  tags: ["maratón", "running", "2024", "42k"],
  start_date: at_time.(-120, 8, 0),
  end_date: at_time.(-120, 16, 0),
  venue_id: venue_retiro.id,
  timezone: "Europe/Madrid"
})

# 19. Archived — past club night
e19 = find_or_create_event.(lucia, company_neon.id, "NEON NYE 2024 — Nochevieja", %{
  title: "NEON NYE 2024 — Nochevieja",
  description: "Fiesta de Nochevieja con countdown, confeti y 8 horas de música non-stop. Sold out en 48 horas. Artistas: Adam Beyer, Richie Hawtin.",
  category: "music",
  tags: ["nochevieja", "techno", "fiesta", "nye"],
  start_date: at_time.(-150, 23, 0),
  end_date: at_time.(-149, 8, 0),
  venue_id: venue_neon.id,
  timezone: "Europe/Madrid"
})

Logger.info("  ✓ 4 archived events created")


# ─── PUBLISH AND ARCHIVE EVENTS ──────────────────────────────────────────────

Logger.info("📢 Setting event visibility states...")

# Publish future events (e1-e12)
published_events = [e1, e2, e3, e4, e5, e6, e7, e8, e9, e10, e11, e12]

for event <- published_events do
  if event.visibility == "draft" do
    # Determine the correct user for publishing based on company
    publisher = cond do
      event.company_id == company_noches.id -> carlos
      event.company_id == company_teatro.id -> elena
      event.company_id == company_sports.id -> miguel
      event.company_id == company_neon.id -> lucia
      true -> carlos
    end
    Events.publish_event(publisher, event.id)
  end
end

# Archive past events (e16-e19)
archived_events = [e16, e17, e18, e19]

for event <- archived_events do
  if event.visibility == "draft" do
    publisher = cond do
      event.company_id == company_noches.id -> carlos
      event.company_id == company_teatro.id -> elena
      event.company_id == company_sports.id -> miguel
      event.company_id == company_neon.id -> lucia
      true -> carlos
    end
    Events.publish_event(publisher, event.id)
    Events.archive_event(publisher, event.id)
  end
end

Logger.info("  ✓ Event visibility states set")

# ---------------------------------------------------------------------------
# 6. Ticket Types (Requirement 110.1)
# ---------------------------------------------------------------------------

Logger.info("🎟️  Seeding ticket types...")

find_or_create_ticket_type = fn(event_id, name, attrs) ->
  case Repo.one(from tt in TicketType, where: tt.event_id == ^event_id and tt.name == ^name, limit: 1) do
    nil ->
      %TicketType{}
      |> TicketType.creation_changeset(Map.put(attrs, :event_id, event_id))
      |> Repo.insert!()

    ticket_type ->
      ticket_type
  end
end

# Festival — Noches de Verano 2025 (e1)
tt_festival_general = find_or_create_ticket_type.(e1.id, "Entrada General", %{
  name: "Entrada General",
  description: "Acceso a todos los escenarios durante los 3 días del festival. Incluye pulsera reutilizable.",
  price: 7500,
  currency: "EUR",
  quantity: 10_000,
  sale_start: at_time.(-30, 10, 0),
  sale_end: at_time.(20, 23, 59)
})

tt_festival_vip = find_or_create_ticket_type.(e1.id, "VIP — Backstage Pass", %{
  name: "VIP — Backstage Pass",
  description: "Acceso VIP con zona reservada, barra libre premium, meet & greet con artistas y parking exclusivo.",
  price: 18000,
  currency: "EUR",
  quantity: 500,
  sale_start: at_time.(-30, 10, 0),
  sale_end: at_time.(20, 23, 59)
})

_tt_festival_early = find_or_create_ticket_type.(e1.id, "Early Bird", %{
  name: "Early Bird",
  description: "Precio especial para los primeros 1.000 compradores. Mismo acceso que Entrada General.",
  price: 4500,
  currency: "EUR",
  quantity: 1000,
  sale_start: at_time.(-60, 10, 0),
  sale_end: at_time.(-15, 23, 59)
})

# Theater — La Casa de Bernarda Alba (e2)
tt_teatro_patio = find_or_create_ticket_type.(e2.id, "Patio de Butacas", %{
  name: "Patio de Butacas",
  description: "Asiento en patio de butacas (filas 1-15). Mejor visibilidad del escenario.",
  price: 3500,
  currency: "EUR",
  quantity: 400,
  sale_start: at_time.(-21, 10, 0),
  sale_end: at_time.(6, 20, 0)
})

_tt_teatro_anfiteatro = find_or_create_ticket_type.(e2.id, "Anfiteatro", %{
  name: "Anfiteatro",
  description: "Asiento en anfiteatro (filas 16-25). Vista panorámica del escenario.",
  price: 2200,
  currency: "EUR",
  quantity: 200,
  sale_start: at_time.(-21, 10, 0),
  sale_end: at_time.(6, 20, 0)
})

_tt_teatro_palco = find_or_create_ticket_type.(e2.id, "Palco Privado (4 personas)", %{
  name: "Palco Privado (4 personas)",
  description: "Palco privado para 4 personas con servicio de catering incluido. Acceso exclusivo.",
  price: 16000,
  currency: "EUR",
  quantity: 20,
  sale_start: at_time.(-21, 10, 0),
  sale_end: at_time.(6, 20, 0)
})

# Marathon (e3)
tt_maraton_popular = find_or_create_ticket_type.(e3.id, "Inscripción Popular", %{
  name: "Inscripción Popular",
  description: "Dorsal, chip de cronometraje, camiseta técnica y bolsa del corredor. Avituallamiento cada 5km.",
  price: 3000,
  currency: "EUR",
  quantity: 6000,
  sale_start: at_time.(-60, 8, 0),
  sale_end: at_time.(34, 23, 59)
})

_tt_maraton_elite = find_or_create_ticket_type.(e3.id, "Inscripción Élite", %{
  name: "Inscripción Élite",
  description: "Cajón de salida preferente, zona VIP de meta, masaje post-carrera y diploma personalizado.",
  price: 6000,
  currency: "EUR",
  quantity: 200,
  sale_start: at_time.(-60, 8, 0),
  sale_end: at_time.(34, 23, 59)
})

# Techno night — Amelie Lens (e4)
tt_neon_general = find_or_create_ticket_type.(e4.id, "Entrada General", %{
  name: "Entrada General",
  description: "Acceso a la sala principal. Incluye guardarropa.",
  price: 2500,
  currency: "EUR",
  quantity: 350,
  sale_start: at_time.(-14, 12, 0),
  sale_end: at_time.(14, 22, 0)
})

_tt_neon_vip = find_or_create_ticket_type.(e4.id, "VIP Table", %{
  name: "VIP Table",
  description: "Mesa reservada en zona elevada con botella premium incluida (4 personas).",
  price: 12000,
  currency: "EUR",
  quantity: 25,
  sale_start: at_time.(-14, 12, 0),
  sale_end: at_time.(14, 22, 0)
})

# Comedy show (e5)
tt_comedia_general = find_or_create_ticket_type.(e5.id, "Entrada General", %{
  name: "Entrada General",
  description: "Asiento libre en la Sala Pequeña. Consumición incluida.",
  price: 1500,
  currency: "EUR",
  quantity: 150,
  sale_start: at_time.(-7, 10, 0),
  sale_end: at_time.(10, 20, 0)
})

# Basketball (e6)
_tt_basket_general = find_or_create_ticket_type.(e6.id, "Grada General", %{
  name: "Grada General",
  description: "Asiento en grada alta. Ambiente garantizado.",
  price: 4500,
  currency: "EUR",
  quantity: 12_000,
  sale_start: at_time.(-30, 10, 0),
  sale_end: at_time.(18, 19, 0)
})

tt_basket_courtside = find_or_create_ticket_type.(e6.id, "Courtside", %{
  name: "Courtside",
  description: "Primera fila a pie de pista. La experiencia más exclusiva del baloncesto español.",
  price: 25000,
  currency: "EUR",
  quantity: 50,
  sale_start: at_time.(-30, 10, 0),
  sale_end: at_time.(18, 19, 0)
})

# Indie concert — Vetusta Morla (e7)
_tt_vetusta_general = find_or_create_ticket_type.(e7.id, "Entrada Numerada", %{
  name: "Entrada Numerada",
  description: "Entrada con asiento numerado. Formato íntimo, aforo reducido.",
  price: 2800,
  currency: "EUR",
  quantity: 180,
  sale_start: at_time.(-14, 10, 0),
  sale_end: at_time.(24, 20, 0)
})

# Flamenco — Sara Baras (e8)
_tt_flamenco_preferente = find_or_create_ticket_type.(e8.id, "Preferente", %{
  name: "Preferente",
  description: "Primeras 8 filas del patio de butacas. Vista inmejorable del tablao.",
  price: 5500,
  currency: "EUR",
  quantity: 250,
  sale_start: at_time.(-21, 10, 0),
  sale_end: at_time.(29, 19, 0)
})

_tt_flamenco_general = find_or_create_ticket_type.(e8.id, "General", %{
  name: "General",
  description: "Asiento en anfiteatro o filas posteriores del patio.",
  price: 3200,
  currency: "EUR",
  quantity: 400,
  sale_start: at_time.(-21, 10, 0),
  sale_end: at_time.(29, 19, 0)
})

# Deep House — Solomun (e9)
tt_solomun_general = find_or_create_ticket_type.(e9.id, "Entrada General", %{
  name: "Entrada General",
  description: "Acceso a sala y terraza. Sesión de 5 horas.",
  price: 3000,
  currency: "EUR",
  quantity: 400,
  sale_start: at_time.(-14, 12, 0),
  sale_end: at_time.(28, 20, 0)
})

# Padel (e10)
_tt_padel_individual = find_or_create_ticket_type.(e10.id, "Inscripción Individual", %{
  name: "Inscripción Individual",
  description: "Inscripción para un jugador. Se asignará pareja aleatoriamente si no se indica compañero.",
  price: 2000,
  currency: "EUR",
  quantity: 128,
  sale_start: at_time.(-30, 8, 0),
  sale_end: at_time.(41, 23, 59)
})

# Children's theater (e11)
_tt_principito_adulto = find_or_create_ticket_type.(e11.id, "Adulto", %{
  name: "Adulto",
  description: "Entrada para adulto acompañante.",
  price: 1800,
  currency: "EUR",
  quantity: 400,
  sale_start: at_time.(-14, 10, 0),
  sale_end: at_time.(12, 16, 0)
})

_tt_principito_infantil = find_or_create_ticket_type.(e11.id, "Infantil (5-12 años)", %{
  name: "Infantil (5-12 años)",
  description: "Entrada infantil. Incluye cuaderno de actividades y pinturas.",
  price: 1200,
  currency: "EUR",
  quantity: 250,
  sale_start: at_time.(-14, 10, 0),
  sale_end: at_time.(12, 16, 0)
})

# NEON Fest (e12)
_tt_neonfest_general = find_or_create_ticket_type.(e12.id, "Entrada General", %{
  name: "Entrada General",
  description: "Acceso a los 3 escenarios durante 12 horas. Pulsera LED incluida.",
  price: 5500,
  currency: "EUR",
  quantity: 8000,
  sale_start: at_time.(-45, 10, 0),
  sale_end: at_time.(49, 23, 59)
})

_tt_neonfest_vip = find_or_create_ticket_type.(e12.id, "VIP Experience", %{
  name: "VIP Experience",
  description: "Zona VIP elevada, barra premium, acceso backstage y afterparty exclusiva.",
  price: 12000,
  currency: "EUR",
  quantity: 300,
  sale_start: at_time.(-45, 10, 0),
  sale_end: at_time.(49, 23, 59)
})

Logger.info("  ✓ 22 ticket types created across 12 events")


# ---------------------------------------------------------------------------
# 7. Orders & Tickets (Requirement 110.1)
# ---------------------------------------------------------------------------

Logger.info("🛒 Seeding demo orders and tickets...")

# Helper to create orders directly (bypassing purchase flow for demo data)
find_or_create_order = fn(user_id, event_id, attrs) ->
  case Repo.one(
    from o in Order,
    where: o.user_id == ^user_id and o.event_id == ^event_id and o.status == "paid",
    limit: 1
  ) do
    nil ->
      %Order{}
      |> Order.creation_changeset(Map.merge(attrs, %{user_id: user_id, event_id: event_id}))
      |> Repo.insert!()
      |> Order.payment_changeset(%{
        status: "paid",
        payment_id: "pi_demo_#{:crypto.strong_rand_bytes(8) |> Base.encode16(case: :lower)}",
        payment_provider: Map.get(attrs, :payment_provider, "stripe")
      })
      |> Repo.update!()

    order ->
      order
  end
end

create_tickets_for_order = fn(order, user_id, ticket_type, event_id, count) ->
  # Check how many tickets already exist for this order + ticket_type
  existing_count = Repo.one(
    from t in Ticket,
    where: t.order_id == ^order.id and t.ticket_type_id == ^ticket_type.id,
    select: count(t.id)
  )

  needed = max(count - existing_count, 0)

  if needed > 0 do
    for _ <- 1..needed do
      qr_data = "#{Ecto.UUID.generate()}:#{ticket_type.id}:#{event_id}"
      qr_hash = :crypto.hash(:sha256, qr_data) |> Base.encode16(case: :lower)
      totp_secret = :crypto.strong_rand_bytes(20) |> Base.encode32(padding: false)

      %Ticket{}
      |> Ticket.creation_changeset(%{
        ticket_type_id: ticket_type.id,
        user_id: user_id,
        order_id: order.id,
        status: "active",
        qr_code_hash: qr_hash,
        totp_secret_encrypted: totp_secret,
        metadata: %{"seat" => nil, "entrance" => "main"}
      })
      |> Repo.insert!()
    end
  end

  # Return the first ticket for reference
  Repo.one(from t in Ticket, where: t.order_id == ^order.id and t.ticket_type_id == ^ticket_type.id, limit: 1)
end

# --- Order 1: Javier buys 2 General tickets for the Festival ---
order_javier_festival = find_or_create_order.(javier.id, e1.id, %{
  total_amount: 15000,
  currency: "EUR",
  payment_provider: "stripe"
})
_t1 = create_tickets_for_order.(order_javier_festival, javier.id, tt_festival_general, e1.id, 2)

# --- Order: memorable demo user (user@zeny.es) — 1 festival ticket ---
order_user_es_festival = find_or_create_order.(user_es.id, e1.id, %{
  total_amount: 7500,
  currency: "EUR",
  payment_provider: "demo"
})
_t_user_es = create_tickets_for_order.(order_user_es_festival, user_es.id, tt_festival_general, e1.id, 1)

# --- Order 2: Sofía buys VIP for the Festival ---
order_sofia_festival = find_or_create_order.(sofia.id, e1.id, %{
  total_amount: 18000,
  currency: "EUR",
  payment_provider: "stripe"
})
_t3 = create_tickets_for_order.(order_sofia_festival, sofia.id, tt_festival_vip, e1.id, 1)

# --- Order 3: David buys theater tickets (Bernarda Alba) ---
order_david_teatro = find_or_create_order.(david.id, e2.id, %{
  total_amount: 7000,
  currency: "EUR",
  payment_provider: "stripe"
})
_t4 = create_tickets_for_order.(order_david_teatro, david.id, tt_teatro_patio, e2.id, 2)

# --- Order 4: Javier buys Amelie Lens ticket ---
order_javier_neon = find_or_create_order.(javier.id, e4.id, %{
  total_amount: 2500,
  currency: "EUR",
  payment_provider: "stripe"
})
_t6 = create_tickets_for_order.(order_javier_neon, javier.id, tt_neon_general, e4.id, 1)

# --- Order 5: Sofía buys comedy show ticket ---
order_sofia_comedia = find_or_create_order.(sofia.id, e5.id, %{
  total_amount: 1500,
  currency: "EUR",
  payment_provider: "stripe"
})
_t7 = create_tickets_for_order.(order_sofia_comedia, sofia.id, tt_comedia_general, e5.id, 1)

# --- Order 6: David buys marathon inscription ---
order_david_maraton = find_or_create_order.(david.id, e3.id, %{
  total_amount: 3000,
  currency: "EUR",
  payment_provider: "stripe"
})
_t8 = create_tickets_for_order.(order_david_maraton, david.id, tt_maraton_popular, e3.id, 1)

# --- Order 7: Javier buys basketball courtside ---
order_javier_basket = find_or_create_order.(javier.id, e6.id, %{
  total_amount: 25000,
  currency: "EUR",
  payment_provider: "stripe"
})
_t9 = create_tickets_for_order.(order_javier_basket, javier.id, tt_basket_courtside, e6.id, 1)

# --- Order 8: Sofía buys Solomun ticket ---
order_sofia_solomun = find_or_create_order.(sofia.id, e9.id, %{
  total_amount: 3000,
  currency: "EUR",
  payment_provider: "stripe"
})
_t10 = create_tickets_for_order.(order_sofia_solomun, sofia.id, tt_solomun_general, e9.id, 1)

# Update sold_count on ticket types to reflect demo purchases
# (In production, purchase_tickets handles this atomically)
update_sold_count = fn(ticket_type, count) ->
  current = Repo.one(from tt in TicketType, where: tt.id == ^ticket_type.id, select: tt.sold_count)
  if current == 0 do
    from(tt in TicketType, where: tt.id == ^ticket_type.id)
    |> Repo.update_all(set: [sold_count: count])
  end
end

update_sold_count.(tt_festival_general, 2)
update_sold_count.(tt_festival_vip, 1)
update_sold_count.(tt_teatro_patio, 2)
update_sold_count.(tt_neon_general, 1)
update_sold_count.(tt_comedia_general, 1)
update_sold_count.(tt_maraton_popular, 1)
update_sold_count.(tt_basket_courtside, 1)
update_sold_count.(tt_solomun_general, 1)

Logger.info("  ✓ 8 paid orders with 10 active tickets created")


# ---------------------------------------------------------------------------
# 8. Scanner Tokens (Requirement 110.1)
# ---------------------------------------------------------------------------

Logger.info("🔑 Seeding scanner tokens...")

# Demo scanner tokens must be active *today* regardless of when the seed runs.
# We always activate them for a window starting one hour ago and lasting a week,
# and the re-seed updates the window (and un-revokes) on tokens that already exist
# so a fresh `mix seed.demo` on demo day never leaves a token "not active yet".
scanner_valid_from = DateTime.add(now, -3600, :second) |> DateTime.truncate(:second)
scanner_valid_until = DateTime.add(now, 7 * 86_400, :second) |> DateTime.truncate(:second)

find_or_create_scanner_token = fn(event_id, label, attrs) ->
  raw_token = Map.get(attrs, :raw_token, "DEMO#{String.slice(label, 0, 2) |> String.upcase()}")

  demo_window = %{
    valid_from: scanner_valid_from,
    valid_until: scanner_valid_until,
    revoked_at: nil
  }

  case Repo.one(
    from st in ScannerToken,
    where: st.event_id == ^event_id and st.label == ^label,
    limit: 1
  ) do
    nil ->
      # Generate a deterministic token for demo (so it's reproducible)
      salt = Application.get_env(:zeny, :scanner_token_salt, "zeny_scanner_salt")
      token_hash = :crypto.hash(:sha256, String.upcase(raw_token) <> salt) |> Base.encode16(case: :lower)

      scanner_token =
        %ScannerToken{}
        |> ScannerToken.creation_changeset(Map.merge(
          Map.drop(attrs, [:raw_token]),
          %{event_id: event_id, token_hash: token_hash}
        ))
        |> Repo.insert!()

      {scanner_token, raw_token}

    scanner_token ->
      # Refresh the validity window (and clear any revocation) so re-running the
      # seed reactivates existing demo tokens for the current day.
      scanner_token =
        scanner_token
        |> Ecto.Changeset.change(demo_window)
        |> Repo.update!()

      {scanner_token, raw_token}
  end
end

# Scanner token for Festival (main entrance)
{_st_festival_main, raw_festival_main} = find_or_create_scanner_token.(e1.id, "Festival — Puerta Principal", %{
  label: "Festival — Puerta Principal",
  entrance_zone: "main",
  valid_from: scanner_valid_from,
  valid_until: scanner_valid_until,
  created_by_id: carlos.id,
  raw_token: "FEST01"
})

# Scanner token for Festival (VIP entrance)
{_st_festival_vip, raw_festival_vip} = find_or_create_scanner_token.(e1.id, "Festival — Acceso VIP", %{
  label: "Festival — Acceso VIP",
  entrance_zone: "vip",
  valid_from: scanner_valid_from,
  valid_until: scanner_valid_until,
  created_by_id: carlos.id,
  raw_token: "FEST02"
})

# Scanner token for Theater
{_st_teatro, raw_teatro} = find_or_create_scanner_token.(e2.id, "Teatro — Entrada Principal", %{
  label: "Teatro — Entrada Principal",
  entrance_zone: "main",
  valid_from: scanner_valid_from,
  valid_until: scanner_valid_until,
  created_by_id: elena.id,
  raw_token: "TEAT01"
})

# Scanner token for Neon Club (Amelie Lens)
{_st_neon, raw_neon} = find_or_create_scanner_token.(e4.id, "NEON — Puerta Principal", %{
  label: "NEON — Puerta Principal",
  entrance_zone: "main",
  valid_from: scanner_valid_from,
  valid_until: scanner_valid_until,
  created_by_id: lucia.id,
  raw_token: "NEON01"
})

# Scanner token for Basketball
{_st_basket, _raw_basket} = find_or_create_scanner_token.(e6.id, "WiZink — Acceso General", %{
  label: "WiZink — Acceso General",
  entrance_zone: "main",
  valid_from: scanner_valid_from,
  valid_until: scanner_valid_until,
  created_by_id: miguel.id,
  raw_token: "WIZK01"
})

Logger.info("  ✓ 5 scanner tokens created")


# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------

Logger.info("""

╔══════════════════════════════════════════════════════════════════╗
║                    🎉 ZENY Demo Seed Complete!                  ║
╠══════════════════════════════════════════════════════════════════╣
║                                                                  ║
║  👤 Users:          12 (passwords Admin123!/Manager123!/User123!) ║
║  🏢 Companies:       4 (music, theater, sports, nightclub)      ║
║  📍 Venues:          7 (festival, theaters, arena, park, club)  ║
║  🎫 Events:         19 (12 published, 3 draft, 4 archived)     ║
║  🎟️  Ticket Types:  22 (2-3 per published event)               ║
║  🛒 Orders:          8 (all paid, across 3 users)               ║
║  🎫 Tickets:        10 (all active, ready for scanning)         ║
║  🔑 Scanner Tokens:  5 (for festival, theater, club, arena)    ║
║                                                                  ║
╠══════════════════════════════════════════════════════════════════╣
║  Passwords: Admin123! | Manager123! | User123!                   ║
║                                                                  ║
║  Live demo (@zeny.es):                                           ║
║    user@zeny.es / User123!  |  manager@zeny.es / Manager123!    ║
║    admin@zeny.es / Admin123!                                     ║
║                                                                  ║
║  All accounts:                                                   ║
║  SUPERADMIN:  admin@zeny.es           / Admin123!               ║
║  SUPPORT:     soporte@zeny.es       / Admin123!               ║
║                                                                  ║
║  Company Admins (Admin123!):                                     ║
║    carlos.garcia@nochesdeverano.es                              ║
║    elena.martinez@teatrolopevega.es                             ║
║    miguel.lopez@madridsports.es                                 ║
║    lucia.fernandez@neonclub.es                                  ║
║                                                                  ║
║  Managers (Manager123!):                                         ║
║    pablo.ruiz@nochesdeverano.es  |  manager@zeny.es            ║
║    ana.sanchez@teatrolopevega.es                                ║
║                                                                  ║
║  Users (User123!):                                               ║
║    user@zeny.es  |  javier.moreno@gmail.com                     ║
║    sofia.diaz@outlook.es  |  david.hernandez@yahoo.es           ║
║                                                                  ║
╠══════════════════════════════════════════════════════════════════╣
║  Scanner Tokens (for demo scanning):                             ║
║                                                                  ║
║    Festival Main:    #{raw_festival_main || "FEST01"}                                       ║
║    Festival VIP:     #{raw_festival_vip || "FEST02"}                                       ║
║    Teatro:           #{raw_teatro || "TEAT01"}                                      ║
║    NEON Club:        #{raw_neon || "NEON01"}                                      ║
║                                                                  ║
╚══════════════════════════════════════════════════════════════════╝
""")
