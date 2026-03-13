# CHANGELOG.md

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added

- Initial planning document: plan-zeny.prompt.md
- Documentation baseline files:
  - STACK.md
  - DOCS.md
  - CONTEXT.md
  - AGENTS.md
  - ROADMAP.md
  - TFG.md
  - SCANNER_BEHAVIOUR.md
- Nx workspace bootstrap files:
  - nx.json
  - nx
  - nx.bat
  - .nx/
- Root Node workspace and scripts:
  - package.json
  - npm workspaces for apps/_ and packages/_
- Monorepo directory skeleton:
  - apps/
  - packages/
  - infrastructure/
  - docs/
  - scripts/
  - .github/workflows/
- App-internal directory skeleton:
  - apps/api/lib/zeny/* domains
  - apps/web/app route groups and component domains
  - apps/mobile-user route/component layout
  - apps/mobile-manager manager/scanner route layout
- Infrastructure and CI stubs:
  - infrastructure/docker/docker-compose.yml
  - infrastructure/docker/docker-compose.prod.yml
  - .github/workflows/api.yml
  - .github/workflows/web.yml
  - .github/workflows/mobile-user.yml
  - .github/workflows/mobile-manager.yml
- `.gitkeep` placeholders across empty scaffold directories.
- TOTP package bootstrap stubs:
  - packages/totp/src/generate.ts
  - packages/totp/src/verify.ts
  - packages/totp/src/hash-cache.ts
  - packages/totp/src/offline.ts

### Changed

- README.md expanded with documentation map and bootstrap status.

### Fixed

- None yet.
