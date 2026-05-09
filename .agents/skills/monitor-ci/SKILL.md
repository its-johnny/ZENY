---
name: monitor-ci
description: Monitor Nx Cloud CI and self-healing results when the user asks to watch, track, or debug CI for a branch.
---

# Monitor CI

Use this for requests such as "monitor CI", "watch CI", "track CI", or "check CI for this branch".

Workflow:
1. Identify the current branch and workspace root.
2. Prefer Nx Cloud status and self-healing data over generic provider checks.
3. Use scripts in `scripts/` when they fit the task.
4. Summarize only the current status, failing targets, recommended fix, and whether a self-healing patch exists.

Helpful files:
- `scripts/ci-poll-decide.mjs`
- `scripts/ci-state-update.mjs`
- `references/fix-flows.md`

Keep output concise. Do not paste raw logs unless the user asks.
