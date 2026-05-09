---
name: nx-generate
description: Use Nx generators for scaffolding apps, libraries, components, and project structure.
---

# Nx Generate

Use immediately when the user asks to scaffold, generate, create a project, add a library, or set up new workspace structure.

Workflow:
1. Inspect available projects or plugins only as needed.
2. Check generator help before choosing flags.
3. Run generators through the workspace package manager.
4. Review generated files before making follow-up edits.
5. Run the smallest relevant lint, typecheck, or test target.

Preferred commands:
- `pnpm exec nx list`
- `pnpm exec nx list <plugin>`
- `pnpm exec nx generate <plugin>:<generator> --help`
- `pnpm exec nx generate <plugin>:<generator> ...`

Do not hand-create Nx project metadata when a generator exists.
