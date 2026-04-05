# Skills Registry

Custom AI skills that provide implementation guidance for ZENY technologies.

## Overview

These skills are loaded automatically based on file patterns and keywords. They guide AI development with patterns, best practices, and gotchas specific to each technology.

**Location**: `~/.claude/skills/` (global — shared across all projects)

## Available Skills

### stripe-patterns

**Trigger**: Files matching `**/stripe/**`, `**/billing/**`, `**/payments/**`; keywords: "stripe", "payment", "checkout", "subscription", "webhook"

**Purpose**: Stripe payment integration patterns for Next.js and Node.js backends.

**Covers**:
- Payment Intents vs Setup Intents (when to use each)
- Webhook signature verification (CRITICAL security pattern)
- Customer management and subscriptions
- Idempotency keys for preventing duplicate charges
- Error handling and retry logic
- Testing with Stripe test card numbers

**Key Security Rules**:
- NEVER expose `STRIPE_SECRET_KEY` on the client
- ALWAYS use raw body for webhook signature verification (not JSON.parse)
- ALWAYS verify `Stripe-Signature` header before processing webhooks
- NEVER store card data — Stripe handles it, store only customer IDs

**Files to read before implementing Stripe features**: skill at `~/.claude/skills/stripe-patterns/SKILL.md`

---

### erlang-otp-patterns

**Trigger**: Files matching `**/*.ex`, `**/*.exs`; keywords: "genserver", "supervisor", "otp", "erlang", "process", "concurrency"

**Purpose**: Erlang/OTP patterns for Elixir — GenServer, supervision trees, BEAM VM internals, fault tolerance.

**Covers**:
- GenServer lifecycle and call vs cast semantics
- Supervisor strategies (one_for_one, one_for_all, rest_for_one)
- Process links vs monitors
- ETS for in-memory shared state
- Task and DynamicSupervisor for one-off async work
- Timers with `Process.send_after` (not `:timer.sleep`)
- Oban background job patterns (used in ZENY)
- Common pitfalls (mailbox floods, blocking calls, mutable state)

**Philosophy**: "Let it crash" — write the happy path, let unexpected states crash the process, let supervisors restart with clean state.

**Files to read before implementing OTP features**: skill at `~/.claude/skills/erlang-otp-patterns/SKILL.md`

---

### postgresql-patterns

**Trigger**: Files matching `**/migrations/**`, `**/*.sql`; keywords: "postgres", "postgresql", "database", "migration", "index", "ecto"

**Purpose**: PostgreSQL schema design, query optimization, indexing, transactions, and performance patterns.

**Covers**:
- Schema design principles (UUIDs for public IDs, timestamptz, check constraints)
- Index strategies: B-tree, partial indexes, GIN, composite indexes
- EXPLAIN ANALYZE for query plans
- Transaction isolation levels (READ COMMITTED, SERIALIZABLE)
- Avoiding N+1 queries (JOIN, Dataloader patterns)
- Cursor-based pagination vs OFFSET (O(1) vs O(n))
- Safe migrations on large tables (3-step approach for NOT NULL)
- Diagnosing slow queries and bloat

**Gotcha**: Meilisearch primary key inference fails with multiple ID fields — use explicit `?primaryKey=id` query param.

**Files to read before working with PostgreSQL**: skill at `~/.claude/skills/postgresql-patterns/SKILL.md`

---

## How Skills Work

### Auto-Loading

Skills are automatically injected into your context when:
1. You open/edit a file matching the skill's `filePatterns`
2. You mention keywords from the skill's `promptSignals.phrases`
3. You invoke the skill explicitly with `/skill-name`

### Using a Skill

When a skill is loaded, follow its guidance exactly. Skills are conservative and tested:
- "CRITICAL" or "NON-NEGOTIABLE" sections must be followed precisely
- Code examples show best practices for the specific context
- Patterns are derived from production experience

### Creating New Skills

If you find yourself giving the same guidance repeatedly, create a skill:

1. Create `~/.claude/skills/skill-name/SKILL.md`
2. Add frontmatter with name, description, filePatterns, promptSignals
3. Document patterns, code examples, and gotchas
4. Reference it in this registry

For details, see `.claude/skills/skill-creator/SKILL.md`

---

## Relationship to CLAUDE.md

- **CLAUDE.md**: Project-level guidance (directory structure, commands, conventions)
- **Skills**: Technology-specific guidance (patterns, security rules, gotchas)
- **CONTEXT.md**: Working memory (what's built, what's missing, current status)
- **.kiro/steering/**: Non-negotiable implementation rules (auth, GraphQL, testing)

All four inform development, but they serve different purposes. When they conflict, check `.kiro/steering/` first (most specific), then CLAUDE.md (project-level), then skills (technology-level).

---

## Next Steps

Skills exist for ZENY's core technologies. If development touches new domains (e.g., Kafka, complex caching), consider creating skills for them.
