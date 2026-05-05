# SQL Injection Prevention Audit

**Last audited:** 2025-07  
**Auditor:** Core Platform Foundation — Task 59  
**Requirements:** 22.1, 22.2, 22.3, 22.4, 22.5

---

## 1. Audit Methodology

The audit covered all Elixir source files under `lib/` using the following
checks:

| Check | Tool / Pattern |
|---|---|
| Raw SQL strings | `grep` for `Ecto.Adapters.SQL`, `Repo.query`, `Repo.query!`, `execute/2` |
| String interpolation in queries | `grep` for `#{}` inside `from`, `where`, `fragment` expressions |
| Changeset bypass | `grep` for `Repo.insert`, `Repo.update`, `Repo.insert!`, `Repo.update!` called without a changeset |
| Dynamic query composition | Manual review of all `from`/`where`/`fragment` usages |

---

## 2. Ecto's Parameterized Query Guarantee

Ecto compiles all query expressions to parameterized SQL at the driver level.
Every value bound with the `^` pin operator is sent as a separate parameter
binding — it is never interpolated into the SQL string.  This means:

```elixir
# SAFE — value is a parameter, never part of the SQL text
where(query, [u], u.email == ^user_supplied_email)
```

The PostgreSQL driver (`postgrex`) receives the query template and the
parameter list separately, so user-supplied values cannot alter the query
structure regardless of their content.

---

## 3. Raw SQL Usages Found

### 3.1 Health Check — `SELECT 1`

**File:** `lib/zeny_web/controllers/health_controller.ex`  
**Line:** ~35  
**Code:**

```elixir
case SQL.query(Zeny.Repo, "SELECT 1", []) do
```

**Assessment:** ✅ SAFE — APPROVED EXCEPTION  
The SQL string is a hardcoded literal with no user input and an empty
parameter list `[]`.  Its sole purpose is to verify database connectivity.
There is no path by which user-supplied data can reach this call.

---

### 3.2 JSONB Containment — `fragment/1`

**File:** `lib/zeny/accounts.ex`  
**Line:** ~306  
**Code:**

```elixir
where: rt.user_id == ^user_id and
       fragment("?::jsonb @> ?::jsonb", rt.device_info, ^device_info)
```

**Assessment:** ✅ SAFE — APPROVED EXCEPTION  
`Ecto.Query.fragment/1` with `?` placeholders and `^` pin operators is fully
parameterized.  The `?` tokens are positional parameter markers that Ecto
replaces with `$1`, `$2`, … in the final prepared statement.  The
`device_info` value is never interpolated into the SQL text.

This pattern is the recommended Ecto approach for JSONB operators that have no
native Ecto DSL equivalent.

---

## 4. String Interpolation Scan Results

No occurrences of `#{}` were found inside any Ecto query expression
(`from`, `where`, `fragment`, `select`, `order_by`, `join`) in application
code under `lib/`.

---

## 5. Changeset Usage Audit

All context modules use Ecto changesets for every insert and update operation:

| Module | Insert changeset | Update changeset |
|---|---|---|
| `Zeny.Accounts` | `User.registration_changeset/2` | `User.profile_changeset/2`, `User.lockout_changeset/2`, `User.avatar_changeset/2`, `User.global_role_changeset/2`, `User.anonymize_changeset/2`, `User.notification_preferences_changeset/2`, `User.email_change_changeset/2` |
| `Zeny.Companies` | `Company.creation_changeset/2`, `UserCompanyRole.changeset/2`, `Invitation.creation_changeset/2` | `Company.update_changeset/2`, `Company.logo_changeset/2`, `Invitation.accept_changeset/2` |
| `Zeny.Events` | `Event.creation_changeset/2` | `Event.update_changeset/2`, `Event.visibility_changeset/2` |
| `Zeny.Venues` | `Venue.creation_changeset/2` | `Venue.update_changeset/2` |

No direct `Repo.insert/1` or `Repo.update/1` calls that bypass changesets were
found in application code.

---

## 6. Dynamic Query Composition

All dynamic query composition uses Ecto's query DSL with pinned values:

```elixir
# accounts.ex — search filter
term = "%#{search}%"
where(query, [u], ilike(u.email, ^term) or ilike(u.username, ^term))

# companies.ex — search filter
term = "%#{search}%"
where(query, [c], ilike(c.name, ^term))

# events.ex — date range filters
where(query, [e], e.start_date >= ^from)
where(query, [e], e.start_date <= ^to)
```

The `%#{search}%` interpolation constructs a LIKE pattern string in Elixir
memory before it is pinned with `^`.  The resulting string is passed as a
parameter binding — it cannot escape the LIKE context or alter the query
structure.

---

## 7. Approved Exceptions Register

| ID | File | Description | Approved reason |
|---|---|---|---|
| SQL-EX-001 | `lib/zeny_web/controllers/health_controller.ex` | `SQL.query(Repo, "SELECT 1", [])` | Hardcoded literal, no user input, connectivity probe only |
| SQL-EX-002 | `lib/zeny/accounts.ex` | `fragment("?::jsonb @> ?::jsonb", ...)` | Ecto parameterized fragment, no string interpolation |

---

## 8. Guidelines for Future Developers

### ✅ Always do

- Use Ecto query DSL (`from`, `where`, `select`, etc.) with `^` pin operators
  for all user-supplied values.
- Use `Ecto.Query.fragment/1` with `?` placeholders when you need a SQL
  operator that has no Ecto DSL equivalent (e.g., JSONB operators, PostGIS).
- Run all inserts and updates through a named changeset function that validates
  and casts input.
- Build dynamic queries by composing Ecto query structs (pipe through
  `where/3`, `order_by/3`, etc.) rather than concatenating SQL strings.

### ❌ Never do

- Interpolate user input into SQL strings: `"SELECT * FROM users WHERE id = #{id}"`.
- Call `Ecto.Adapters.SQL.query/3` with a string that contains user-supplied
  data.
- Use `Repo.query/2` or `Repo.query!/2` with dynamic SQL outside of approved
  migrations.
- Bypass changesets by calling `Repo.insert(%Schema{field: user_value})` directly.

### ⚠️ Adding a new raw SQL exception

If you genuinely need raw SQL (e.g., a complex migration, a one-off admin
script), you must:

1. Add a `# APPROVED_RAW_SQL: <reason>` comment directly above the call.
2. Ensure the parameter list `[]` contains all user-supplied values — never
   interpolate them into the string.
3. Add an entry to the **Approved Exceptions Register** in this document.
4. Get a code review from a second engineer before merging.

---

## 9. Compliance Summary

| Requirement | Status | Notes |
|---|---|---|
| 22.1 — Parameterized queries for all DB operations | ✅ Compliant | Ecto guarantees this by default; verified no raw SQL with user input |
| 22.2 — Ecto changesets for all validation and insertion | ✅ Compliant | All context modules use named changeset functions |
| 22.3 — Reject raw SQL except approved migrations | ✅ Compliant | Two approved exceptions documented (SQL-EX-001, SQL-EX-002) |
| 22.4 — Validate and sanitize user input in queries | ✅ Compliant | Changesets validate types/formats; Ecto parameterizes query values |
| 22.5 — Ecto query composition for dynamic queries | ✅ Compliant | All dynamic filters use Ecto DSL with pinned values |
