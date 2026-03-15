---
inclusion: manual
---

# Scanner Context for ZENY

Read `SCANNER_BEHAVIOUR.md` in full before touching any scanner or TOTP code.
This file is a quick-reference summary only.

## Scanner Auth Lane

Scanner tokens are completely separate from user JWTs:
- Issued per-event, scoped to that event only
- Stored as hashes in DB
- Cannot access any user account endpoint
- Activated by a MANAGER or COMPANY_ADMIN before the event

## Online Validation Flow

1. Scanner sends ticket token to `POST /api/v1/scanner/verify`
2. API checks token hash against DB
3. API checks ticket status (not already scanned, not revoked)
4. API marks ticket as scanned with timestamp + scanner ID
5. API returns `{valid: true}` or `{valid: false, reason: "..."}`
6. Audit log entry created for every attempt

Target: < 100ms p99

## Offline Validation Flow

1. Scanner downloads encrypted hash cache before event
2. Cache stored in device secure storage (never plain storage)
3. Validation runs against local cache — no network call
4. Scan result queued for sync
5. On reconnect, sync queue is flushed to API
6. Conflict resolution follows SCANNER_BEHAVIOUR.md strategy

Target: < 50ms

## Invariants (never break these)

- Online and offline flows must produce equivalent audit trails
- A ticket cannot be marked valid twice (idempotency)
- Scanner token revocation must propagate before next cache refresh
- Every scan attempt — success or failure — is logged
