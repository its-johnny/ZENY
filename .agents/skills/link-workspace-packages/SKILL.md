---
name: link-workspace-packages
description: Link sibling workspace packages in monorepos when local package imports fail or a new package must depend on another workspace package.
---

# Link Workspace Packages

Use this when an import from a sibling package fails, when TypeScript cannot resolve an `@org/*` workspace package, or after creating a new package that depends on another local package.

Workflow:
1. Detect the package manager from the lockfile.
2. Identify the consuming package and the package being imported.
3. Add the dependency with the package manager workspace command.
4. Run the smallest relevant typecheck or build.

Prefer:
- `pnpm --filter <consumer> add <package>@workspace:*`
- `pnpm exec nx run <consumer>:typecheck`

Do not patch around missing workspace links with ad hoc `tsconfig` paths or copied source files.
