---
name: nx-run-tasks
description: Run Nx targets such as build, test, lint, typecheck, serve, e2e, or affected task sets.
---

# Nx Run Tasks

Use when the user asks to run, verify, serve, build, lint, test, typecheck, or debug an Nx target.

Workflow:
1. Identify the project and target.
2. Prefer `pnpm exec nx run <project>:<target>` for one target.
3. Prefer `pnpm exec nx affected --target=<target>` for scoped validation.
4. If a target is missing, inspect the project configuration before guessing.
5. Summarize failures with the target name and the actionable error.

Helpful commands:
- `pnpm exec nx show projects`
- `pnpm exec nx show project <project>`
- `pnpm exec nx run <project>:<target>`
- `pnpm exec nx affected --target=<target>`

For API Mix commands, use `bash run_in_api.sh mix ...` instead of Nx unless the workspace target explicitly wraps it.
