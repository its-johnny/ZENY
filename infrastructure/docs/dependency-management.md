# Dependency Management Process

Requirements: 70.1, 70.2, 70.3, 70.4, 70.5, 70.6, 70.7

## Overview

ZENY uses automated dependency management via GitHub Dependabot with CI vulnerability scanning to ensure dependencies remain secure and up-to-date.

## Lock Files

All package managers use lock files to ensure reproducible builds:

| Ecosystem | Lock File | Location |
|---|---|---|
| Elixir/Mix | `mix.lock` | `apps/api/mix.lock` |
| pnpm | `pnpm-lock.yaml` | Repository root |

Lock files MUST be committed. Never use `--no-lockfile` in CI.

## Automated Updates (Dependabot)

Configuration: `.github/dependabot.yml`

### Update Schedule

- **Frequency**: Weekly (Monday 09:00 Europe/Madrid)
- **Ecosystems**: Mix (Elixir), npm (all JS apps/packages), GitHub Actions
- **Grouping**: Related packages grouped to reduce PR noise (e.g., all Phoenix deps together)

### PR Workflow

1. Dependabot opens a PR with the dependency update
2. CI runs automatically (lint, typecheck, test, security scan)
3. Reviewer checks:
   - CI passes
   - No breaking changes in changelog
   - No new vulnerabilities introduced
4. Merge if all checks pass

### Grouping Strategy

| Group | Packages | Rationale |
|---|---|---|
| phoenix | phoenix, phoenix_ecto, plug_cowboy | Core framework, test together |
| absinthe | absinthe, absinthe_plug, dataloader | GraphQL layer |
| telemetry | telemetry_*, opentelemetry_* | Observability stack |
| dev-tools | credo, dialyxir, excoveralls, etc. | Dev-only, low risk |
| next | next, @next/* | Web framework |
| react | react, react-dom | UI library |
| expo | expo, expo-* | Mobile framework |
| react-native | react-native, react-native-* | Mobile runtime |
| nx | nx, nx-cloud | Build system |

## Vulnerability Scanning

### CI Pipeline (Every PR + Weekly)

The `.github/workflows/security.yml` workflow runs:

1. **mix deps.audit** — Checks Hex packages against known advisories
2. **sobelow** — Static security analysis for Phoenix applications
3. **pnpm audit** — Checks npm packages against known advisories
4. **CodeQL** — GitHub's semantic code analysis for JS/TS
5. **TruffleHog** — Scans for accidentally committed secrets
6. **Dependency Review** — Blocks PRs introducing high-severity vulnerabilities

### Alert Configuration

| Severity | Action | SLA |
|---|---|---|
| Critical | CI fails, Slack alert, immediate fix required | 48 hours |
| High | CI fails (dependency-review), team notification | 7 days |
| Moderate | CI warns (continue-on-error), tracked in backlog | 30 days |
| Low | Informational, fix in next update cycle | 90 days |

### Manual Scanning

```bash
# Elixir dependency vulnerabilities
bash run_in_api.sh mix deps.audit

# Elixir static security analysis
bash run_in_api.sh mix sobelow --config

# Node.js vulnerabilities
pnpm audit

# Check for outdated packages
bash run_in_api.sh mix hex.outdated
pnpm outdated
```

## Update Process

### Routine Updates (Weekly)

1. Review Dependabot PRs on Monday
2. Check CI status for each PR
3. Review changelogs for breaking changes
4. Merge passing PRs
5. Monitor production after deployment

### Critical Vulnerability Response

**SLA: 48 hours from disclosure**

1. **Identify**: Automated alert via CI or GitHub Security Advisories
2. **Assess**: Determine if vulnerability is exploitable in our context
3. **Fix**: Update the affected dependency
   ```bash
   # Elixir
   bash run_in_api.sh mix deps.update <package_name>
   
   # Node.js
   pnpm update <package_name>
   ```
4. **Test**: Run full test suite
   ```bash
   bash run_in_api.sh mix test
   pnpm exec nx run-many --all --target=test
   ```
5. **Deploy**: Fast-track through staging → production
6. **Document**: Update known vulnerabilities table below

### Breaking Changes

When a dependency update introduces breaking changes:

1. Create a dedicated branch: `chore/upgrade-<package>-<version>`
2. Apply migration steps from the package changelog
3. Update affected code
4. Run full test suite
5. Request code review
6. Deploy to staging for validation before production

## Known Vulnerabilities & Mitigations

| Package | CVE/Advisory | Severity | Status | Mitigation |
|---|---|---|---|---|
| — | — | — | — | No known unpatched vulnerabilities at time of writing |

*Last reviewed: Initial audit*

## Tools Reference

| Tool | Purpose | Ecosystem |
|---|---|---|
| mix_audit | Hex advisory database check | Elixir |
| sobelow | Phoenix static security analysis | Elixir |
| pnpm audit | npm advisory database check | Node.js |
| CodeQL | Semantic code analysis | JavaScript/TypeScript |
| TruffleHog | Secret detection | All |
| Dependency Review Action | PR-level vulnerability gate | All |
| Dependabot | Automated update PRs | All |

## Compliance

- Lock files ensure reproducible builds (Requirement 70.1)
- CI scanning on every PR (Requirement 70.2)
- Weekly automated updates (Requirement 70.3)
- 48-hour SLA for critical vulnerabilities (Requirement 70.4)
- Known vulnerabilities documented above (Requirement 70.5)
- Dependabot configured for all ecosystems (Requirement 70.6)
- CI must pass before merge (Requirement 70.7)
