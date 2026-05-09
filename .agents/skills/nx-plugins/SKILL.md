---
name: nx-plugins
description: Find, evaluate, and add Nx plugins for frameworks, tooling, or new project capabilities.
---

# Nx Plugins

Use when the user asks to add Nx support for a technology or discover available Nx plugins.

Workflow:
1. Check installed and available plugins with `pnpm exec nx list`.
2. Inspect plugin generators with `pnpm exec nx list <plugin>`.
3. Add plugins through Nx or the package manager according to plugin docs.
4. Run the relevant generated or affected target.

Prefer official Nx plugins when they cover the use case.
