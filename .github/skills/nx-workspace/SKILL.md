---
name: nx-workspace
description: Explore Nx workspace projects, targets, dependencies, affected sets, and configuration.
---

# Nx Workspace

Use when answering questions about workspace structure, projects, targets, dependencies, or when an Nx command fails because configuration is unclear.

Workflow:
1. Inspect projects with Nx commands before reading many files.
2. Use JSON output when it will make the answer more precise.
3. Check project targets before running or editing them.
4. Use affected analysis for change-scoped impact.

Helpful commands:
- `pnpm exec nx show projects`
- `pnpm exec nx show project <project>`
- `pnpm exec nx graph --print`
- `pnpm exec nx affected --target=<target> --dry-run`

Reference:
- `references/AFFECTED.md`

Return concise findings with project names, target names, and file paths.
