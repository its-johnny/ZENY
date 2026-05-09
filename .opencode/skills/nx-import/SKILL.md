---
name: nx-import
description: Import, merge, or combine repositories into an Nx workspace using Nx import workflows.
---

# Nx Import

Use when the user wants to bring another repository into this monorepo, adopt Nx across repos, or preserve history while moving projects.

Workflow:
1. Confirm source repository, target directory, and history expectations.
2. Inspect current workspace layout and package manager.
3. Use Nx import tooling where available.
4. Read only the relevant reference file for the imported stack.
5. Verify project configuration and affected tasks after import.

References:
- `references/NEXT.md`
- `references/VITE.md`
- `references/JEST.md`
- `references/ESLINT.md`
- `references/TURBOREPO.md`
- `references/GRADLE.md`

Do not flatten history or rewrite unrelated workspace configuration without explicit approval.
