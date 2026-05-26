# 5. SCANNER BEHAVIOUR

> Complete Scanner Mode specification for ZENY Manager.
> Copy this file verbatim to the project root as SCANNER_BEHAVIOUR.md.
> Reference from AGENTS.md, CONTEXT.md, and DOCS.md.

---

## Overview

Scanner Mode is a dedicated operational mode inside the **ZENY Manager** app used by door staff to validate attendee tickets at event entrances. It is designed to work reliably in real-world venue conditions: low light, poor connectivity, high throughput, and non-technical operators.

Scanner Mode is intentionally separate from Manager Mode. It requires no user account — only a short, human-readable **scanner token** issued by the event organizer.

---

## 1. Scanner Token

### Design

- Short, human-readable, case-insensitive alphanumeric string
- Max 8 characters
- Examples: `DOOR1`, `VIP-A`, `STAGE2`, `FX7K`
- Can be **manually set** by the organizer (memorable, meaningful) or **auto-generated**
- One token per entrance point per event (e.g. Main Door, VIP Gate, Backstage)
- Each token is scoped to: `event_id` + `valid_from` + `valid_until`
- Stored **hashed** (SHA-256 + salt) in the database — never in plaintext after creation
- Revocable instantly from Manager Mode → Event → Team

### Token Creation (Manager Mode)

```
Event Dashboard → Team → Scanner Tokens → [ + New Token ]

  Label:          "Main Door"
  Token:          [ DOOR1 ]  ← manually set or auto-generated
  Valid from:     2025-06-21 18:00
  Valid until:    2025-06-22 04:00
  Entrance zone:  Main | VIP | Backstage  ← optional, filters the hash cache
```

### Token Management UI

```
Active Tokens:

  DOOR1  · Main Door  · 243 scans  · Last used 2 min ago  · 🟢 Online  [ Revoke ]
  VIP-A  · VIP Gate   ·  18 scans  · Last used 8 min ago  · 🔴 Offline [ Revoke ]
  STAGE2 · Backstage  ·   3 scans  · Never used           · —          [ Revoke ]
```

---

## 2. Token Entry & Activation Flow

```
Staff opens ZENY Manager app
  → Taps "Scanner Mode"
  → Enters short token (e.g. "DOOR1") — keyboard or manual input
  → App sends token to backend: POST /api/scanner/activate

      ✓ Valid token
          → Server returns encrypted hash cache for that event/zone
          → Cache stored in device SecureStore (encrypted at rest)
          → Scanner Mode activates — camera opens immediately

      ✗ Invalid token
          → "Token not recognised" error
          → ✗ Expired token: "This token has expired"
          → ✗ Revoked token: "This token has been revoked"
          → Cannot proceed until valid token entered
```

---

## 3. Hash Cache

### What it is

On token activation, the server sends a **cache of hashed ticket identifiers** for that event (and entrance zone if scoped). This cache is the single source of truth for offline validation.

### Hash Construction

```
hash = SHA-256( ticket_id + event_id + server_secret_pepper )
```

- Hashes are one-way — cannot be reversed to obtain ticket IDs
- Pepper is server-side only — a stolen cache is cryptographically useless without it
- Hash is stable per ticket — the same ticket always produces the same hash

### Cache Structure

```typescript
interface TicketHashEntry {
  hash: string; // SHA-256(ticket_id + event_id + pepper)
  totpSecret: string; // Base32 ticket secret, only inside the AES-256-GCM cache plaintext
  tierName: string; // "General Admission" | "VIP" | "Early Bird" etc.
  holderName: string; // Truncated for privacy: "J. García"
  seat?: string; // "Row C - Seat 14" — only if assigned seating
  isTransferred: boolean; // True if ticket was resold via F2F marketplace
}

interface ScannerHashCache {
  eventId: string;
  eventName: string;
  venueLabel: string; // e.g. "Main Stage, WiZink Center"
  tokenLabel: string; // e.g. "Main Door"
  tokenPrefix: string; // First 3 chars only — shown in UI for confirmation
  entranceZone?: string;
  entries: TicketHashEntry[];
  generatedAt: Date;
  validUntil: Date; // event_end + 3h buffer (configurable)
  schemaVersion: string; // For forward compatibility
}
```

### Cache Size

- ~250–350 bytes per entry (hash + TOTP secret + metadata)
- 10,000 ticket event ≈ ~2–3 MB — trivial to store and load
- Cache is compressed (gzip) in transit and at rest

### Cache Freshness

- Downloaded fresh on each token activation
- On reconnect after signal loss: re-syncs cache automatically
- Invalidated tickets pushed via Phoenix Channel → local cache patched in real time
- Cache expires at `validUntil` — scanner cannot operate past this time

---

## 4. QR Scan Validation Flow

### QR Payload Structure

```
{ ticketId: string, eventId: string, totp: string }
```

TOTP rotates every 30 seconds. Online and offline validation both reject stale
codes with ±1 window drift. Offline mode reads the ticket `totpSecret` from the
encrypted cache plaintext; it is never exposed outside that cache envelope.

### Validation Decision Tree

```
Staff points camera at attendee's QR code
  → App decodes QR payload
  → App computes: SHA-256(ticketId + eventId + pepper)
    (pepper is inside the encrypted cache, only decryptable on this device)

  CONNECTIVITY CHECK:
  ┌─────────────────────────────────────────────────────┐
  │ 🟢 ONLINE                                           │
  │   → POST /api/scanner/verify (X-Scanner-Token)      │
  │   → Server validates: hash + TOTP + not-used        │
  │   → Returns: valid | already_used | invalid         │
  │   → Display result                                  │
  └─────────────────────────────────────────────────────┘
  ┌─────────────────────────────────────────────────────┐
  │ 🟡 DEGRADED / 🔴 OFFLINE                           │
  │   → Check hash and TOTP against local cache:        │
  │                                                     │
  │   FOUND in cache + TOTP stale                       │
  │     → Show INVALID screen                           │
  │                                                     │
  │   FOUND in cache + NOT in local used log            │
  │     → Write to local used log (SQLite)              │
  │     → Show VALID screen                             │
  │     → Queue sync event                              │
  │                                                     │
  │   FOUND in cache + ALREADY in local used log        │
  │     → Show ALREADY USED screen                      │
  │     → Display local scan timestamp                  │
  │                                                     │
  │   NOT FOUND in cache                                │
  │     → Show NOT IN CACHE screen                      │
  │     → Offer manual lookup                           │
  └─────────────────────────────────────────────────────┘
```

---

## 5. Scanner UI States

All result screens are full-screen, high-contrast, readable in sunlight and darkness.

| State           | Screen                              | Color                  | Icon | Duration         |
| --------------- | ----------------------------------- | ---------------------- | ---- | ---------------- |
| `IDLE`          | Pulsing scan frame, "Ready to scan" | Brand purple           | ◎    | Until scan       |
| `SCANNING`      | Live camera viewfinder              | —                      | —    | Until result     |
| `VALID`         | Holder name + tier displayed        | Full screen GREEN      | ✓    | 2s → auto-return |
| `ALREADY_USED`  | "Checked in at [time]"              | Full screen ORANGE     | ✗    | Tap to dismiss   |
| `INVALID`       | Reason code displayed               | Full screen RED        | ✗    | Tap to dismiss   |
| `OFFLINE_VALID` | Valid + "⚠ Offline — Sync pending"  | GREEN + warning banner | ✓    | 2s → auto-return |
| `NOT_IN_CACHE`  | "Not found — Manual check"          | Full screen AMBER      | ?    | Tap to dismiss   |
| `MANUAL_CHECK`  | Search UI (name / ticket ID)        | Surface                | —    | Staff action     |

### Connectivity Indicator (always visible in scanner header)

```
┌──────────────────────────────────┐
│  DOOR1 · Main Door          🟢  │  ← token label + connectivity dot
│  WiZink Center · Main Stage      │
│  243 scanned · 1,257 remaining   │
└──────────────────────────────────┘
```

- 🟢 Online — live validation active
- 🟡 Degraded — intermittent, offline fallback active
- 🔴 Offline — BACKUP MODE — offline validation, sync pending

---

## 6. Offline Sync Queue

### Structure

```typescript
interface PendingScan {
  id: string; // Local UUID
  hash: string; // Ticket hash scanned
  ticketId: string; // Decoded from QR
  eventId: string;
  tokenId: string;
  deviceId: string;
  scannedAt: Date; // Local device timestamp
  result: "valid" | "already_used" | "not_in_cache";
  synced: boolean;
}
```

### Sync Trigger

- Automatic: fires immediately when connectivity restored
- Manual: "Sync now" button visible when queue non-empty
- Endpoint: `POST /api/scanner/sync`
- Server returns: confirmed | conflict | rejected per scan

### Conflict Handling

If same ticket hash scanned at two offline doors simultaneously:

- Server detects duplicate on sync
- **First timestamp wins** — authoritative check-in
- Second flagged as `DUPLICATE_CONFLICT`
- Both scanner devices receive conflict notification
- Logged in Manager dashboard: both token IDs, both timestamps, device IDs
- Manager notified via push notification

---

## 7. Manual Backup Mode

Used when QR cannot be scanned (damaged ticket, phone dead, screen broken).

```
Scanner UI → ≡ Menu → Manual Check

  Search by:
  ○ Attendee name
  ○ Ticket ID (typed manually)
  ○ Phone number (last 4 digits)

  Results from:
  → Local cache (offline)
  → Live API (online)

  On match:
  → Show ticket details (name, tier, seat, status)
  → [ ✓ Check In ] button
  → Logged with: token ID, device ID, timestamp, method: "manual"
```

---

## 8. Real-time Updates via Phoenix Channel

Scanner subscribes to event channel on activation.

### Received by scanner:

| Event                | Action                                        |
| -------------------- | --------------------------------------------- |
| `ticket:invalidated` | Patch local cache — flag that hash as invalid |
| `ticket:added`       | Append new hash entry to local cache          |
| `capacity:update`    | Update live counter in scanner header         |
| `door:message`       | Display manager broadcast on screen           |
| `token:revoked`      | Exit scanner mode gracefully, show message    |

### Published by scanner:

| Event            | Trigger                                                     |
| ---------------- | ----------------------------------------------------------- |
| `scan:completed` | Every scan — powers live check-in feed in Manager dashboard |
| `scan:conflict`  | Local deduplication detects suspicious re-scan              |

---

## 9. Camera & Performance Requirements

- Use **react-native-vision-camera** (not expo-camera)
- Low-light optimization: auto-exposure boost, high frame rate barcode detection
- QR at arm's length in darkness (concert/nightclub conditions)

Target performance:

- Camera open → QR detected: **< 200ms**
- QR detected → result displayed (online): **< 500ms**
- QR detected → result displayed (offline): **< 50ms**

- Auto-torch toggle for dark environments
- Haptic feedback: distinct patterns per outcome (valid / used / invalid)
- Audio feedback: optional sounds, respects device silent mode

---

## 10. Security Constraints

- Hash cache: AES-256-GCM encrypted in SecureStore — unreadable outside app
- Server pepper: never transmitted directly — embedded inside encrypted cache blob
- Ticket TOTP secrets: embedded only inside the encrypted cache blob for offline
  screenshot protection; never logged or shown in UI
- Scanner token: hashed in DB — DB breach does not expose valid tokens
- Token scoped to event + time window — cannot reuse outside validity
- Token revocation: < 1 second from Manager Mode, via Phoenix Channel
- Full audit log per scan: token ID, device ID, timestamp, result
- Scanner Mode: no access to Manager features, user data, financial data, other events
- Biometric/PIN re-auth required when switching between Manager and Scanner Mode

---

## 11. REST Endpoints (Scanner-specific)

All use `X-Scanner-Token` header — no JWT required.

```
POST /api/scanner/activate
  Body:    { token: string, deviceId: string }
  Returns: { encryptedCache: string, channelToken: string, eventMeta: object }

POST /api/scanner/verify
  Body:    { qrPayload: string }
  Returns: { result: 'valid' | 'already_used' | 'invalid', ticket?: TicketSummary }

POST /api/scanner/sync
  Body:    { scans: PendingScan[] }
  Returns: { results: SyncResult[], conflicts: ConflictEvent[] }

GET  /api/scanner/cache/refresh
  Returns: { delta: TicketHashEntry[] }  ← only entries changed since last sync
```

---

## 12. Edge Cases to Handle

| Scenario                                 | Behaviour                                                      |
| ---------------------------------------- | -------------------------------------------------------------- |
| Attendee screenshots QR                  | TOTP has rotated — screenshot is stale — `INVALID`             |
| Same ticket scanned twice online         | Second scan → `ALREADY_USED` immediately                       |
| Same ticket scanned at two offline doors | Post-sync conflict — first timestamp wins                      |
| Token used after `valid_until`           | `POST /activate` rejected — token expired                      |
| Token revoked mid-event                  | Phoenix Channel `token:revoked` — scanner exits gracefully     |
| Event capacity reached                   | Scanner notified via channel — can still scan, manager decides |
| Cache not found for ticket               | `NOT_IN_CACHE` → manual check offered                          |
| Device clock skewed                      | Online/offline TOTP allows ±1 window drift (60s tolerance)     |
| App killed mid-scan                      | Local SQLite log preserved — sync resumes on next open         |
| New tickets added after cache download   | Phoenix Channel `ticket:added` — cache patched live            |
