# apps/mobile-manager — ZENY Manager (Expo)

Expo/React Native app for event managers and door staff. Two modes: **Manager** (event/venue management) and **Scanner** (offline-capable ticket validation).

## Purpose within ZENY

The scanner mode is ZENY's core technical differentiator. It must:
- Validate tickets in <500ms online, <50ms offline
- Work without internet at venues (degraded connectivity is the norm)
- Maintain a cryptographic hash cache synced from the API
- Log every scan attempt for full audit trail

**Before touching anything scanner-related, read `SCANNER_BEHAVIOUR.md` in full.** It is the contract.

## Status

Not yet scaffolded. Phase 5 in `tasks.md` covers the initial scaffold.

## Planned Structure (from design.md)

```
app/
  (auth)/              Scanner token activation, manager login
  (manager)/           Event management, venue management, analytics
  (scanner)/           Scanner mode — camera, validation UI, manual lookup
components/
  scanner/
    CameraView         react-native-vision-camera integration
    ResultOverlay      VALID / ALREADY_USED / INVALID / OFFLINE_VALID states
    ManualLookup       Search by name / ticket ID / phone last 4
lib/
  scanner/
    hashCache          Encrypted cache (AES-256-GCM via SecureStore)
    validator          Online + offline validation logic
    syncQueue          SQLite queue, auto-sync on connectivity restore
    channel            Phoenix Channel client (real-time updates)
```

## Scanner UI States

| State | Color | Meaning |
|-------|-------|---------|
| VALID | Green | Ticket valid, first scan |
| ALREADY_USED | Orange | Already scanned |
| INVALID | Red | Hash not recognized |
| OFFLINE_VALID | Green + warning | Valid locally, not confirmed online |
| NOT_IN_CACHE | Amber | Not in local cache — manual check |
| MANUAL_CHECK | Grey | Fallback to manual lookup |

## Key Dependencies

| Dep | Purpose |
|-----|---------|
| Expo Router | File-based navigation |
| react-native-vision-camera | QR code scanning, low-light optimisation |
| Expo SecureStore | AES-256-GCM hash cache storage |
| expo-sqlite | Offline scan queue persistence |
| packages/totp | TOTP/scanner crypto helpers |
| packages/api-client | GraphQL client + scanner REST endpoints |

## Commands

```bash
npm exec nx run mobile-manager:start    # Expo dev server
npm exec nx run mobile-manager:ios
npm exec nx run mobile-manager:android
npm exec nx run mobile-manager:lint
npm exec nx run mobile-manager:typecheck
```

## Scanner Invariants (never break these)

1. Scanner tokens are a **separate auth lane** from user JWTs — never mix them
2. Online and offline validation must be **behaviourally equivalent** (same audit trail)
3. Every scan attempt — valid or invalid — must produce an **audit log entry**
4. Hash cache must live in **SecureStore** (AES-256-GCM) — never plain AsyncStorage
5. Conflict resolution: **first timestamp wins** (server-side arbitration on sync)
6. Token revocation must propagate in **<1 second** via Phoenix Channel

## Context Management

The scanner system is the most complex part of this app. Treat it as a black box until you've read `SCANNER_BEHAVIOUR.md`.

### Delegation Rules

- Trigger: task requires reading 3+ files → spawn subagent
- Trigger: understanding scanner validation flow, cache structure, or sync queue → subagent
- Trigger: tracing a QR scan through the full validation pipeline → subagent

### Subagent Contract

- Return concise structured summary only: **Finding** + **Relevant files** + **Recommendation**
- Never return raw file contents to the main session
- No findings → return single line: "No relevant findings."

### Decision Guide

```
Task type                               → Where to run
────────────────────────────────────────────────────────
Editing 1–2 already-known files         → Main session
Understanding scanner validation flow   → Subagent (read SCANNER_BEHAVIOUR.md first)
Tracing QR → result pipeline            → Subagent
Reading SecureStore or SQLite schema    → Subagent
Writing components, hooks, validators   → Main session (post-summary)
```

## Performance Targets

- Camera → QR decode: <200ms
- QR → validation result (online): <500ms
- QR → validation result (offline): <50ms
- Cache refresh: background, non-blocking
