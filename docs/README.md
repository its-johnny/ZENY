# ZENY Documentation

Complete documentation index for the ZENY ticketing platform — a TFG (Trabajo de Fin de Grado) project.

> **For agent context** (what is built, what to build next, architecture decisions): see `AGENTS.md`, `STACK.md`, `CONTEXT.md`, `ROADMAP.md` at the repo root — those are living working documents for agents, not end-user guides.

---

## Document Index

### Academic / TFG Documents

| Document | Path | Description |
|----------|------|-------------|
| Memoria del Proyecto | [`docs/TFG.md`](./TFG.md) | Main TFG document: objectives, methodology, results, conclusions |
| Manual Técnico | [`docs/Manual_Tecnico.md`](./Manual_Tecnico.md) | System architecture, data models, auth flows, deployment, configuration |
| Manual de Usuario | [`docs/Manual_Usuario.md`](./Manual_Usuario.md) | User guide: registration, ticket purchase, scanning, event management |
| Technical Report | [`docs/TECHNICAL_REPORT.md`](./TECHNICAL_REPORT.md) | Technology choices, ADRs, security model, performance characteristics |
| Presentation | [`docs/PRESENTATION.md`](./PRESENTATION.md) | Marp slide deck (export with `pnpm presentation:pdf` → `docs/pdf/ZENY_TFG_Presentation.pdf`) |
| Demo Script | [`docs/DEMO_SCRIPT.md`](./DEMO_SCRIPT.md) | Step-by-step walkthrough for the live demo |
| Demo accounts & commands | [`docs/DEMO_CUENTAS_Y_COMANDOS.md`](./DEMO_CUENTAS_Y_COMANDOS.md) | TFG credentials, commands, gotchas |
| Demo start | [`docs/DEMO_START.md`](./DEMO_START.md) | Full stack startup (`start_demo`) |

### Developer Guides

| Document | Path | Description |
|----------|------|-------------|
| Setup | [`docs/SETUP.md`](./SETUP.md) | Prerequisites, Docker Compose, env config, DB setup |
| Architecture | [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md) | System overview, modules, data models, auth flow |
| Architecture Diagrams | [`docs/ARCHITECTURE_DIAGRAMS.md`](./ARCHITECTURE_DIAGRAMS.md) | C4 diagrams (context, container, component) |
| Deployment | [`docs/DEPLOYMENT.md`](./DEPLOYMENT.md) | Docker build, K8s, migrations, rollback |
| AWS Deployment | [`docs/AWS_DEPLOYMENT.md`](./AWS_DEPLOYMENT.md) | AWS infrastructure options and cost estimates |
| NAS Deployment | [`docs/NAS_DEPLOYMENT.md`](./NAS_DEPLOYMENT.md) | Self-hosted NAS deployment guide |
| Troubleshooting | [`docs/TROUBLESHOOTING.md`](./TROUBLESHOOTING.md) | Common issues, debugging, log analysis |
| E2E Testing | [`docs/E2E_TESTING.md`](./E2E_TESTING.md) | End-to-end test setup and execution |
| Performance | [`docs/PERFORMANCE.md`](./PERFORMANCE.md) | Performance targets and benchmarks |
| Security Checklist | [`docs/SECURITY_CHECKLIST.md`](./SECURITY_CHECKLIST.md) | Security audit and compliance checklist |
| Stripe Setup | [`docs/STRIPE_SETUP.md`](./STRIPE_SETUP.md) | Stripe integration configuration |

### API Reference

| Resource | URL / Path | Description |
|----------|-----------|-------------|
| GraphQL Playground | `http://localhost:4000/graphiql` | Interactive GraphQL explorer (dev only) |
| GraphQL SDL | `http://localhost:4000/docs/graphql.sdl` | Full schema in SDL format |
| GraphQL JSON | `http://localhost:4000/docs/graphql.json` | Introspection result as JSON |
| OpenAPI (REST) | `http://localhost:4000/docs/openapi.json` | REST/webhook endpoints spec |
| API Docs Index | `http://localhost:4000/docs` | Development docs landing page |

---

## Accessing the Web Documentation Page

The web app includes a `/docs` page that renders a documentation index with links to all documents:

```bash
# Start the web app
pnpm exec nx run web:dev

# Visit http://localhost:3000/docs
```

---

## Generating PDFs

PDF versions of the academic documents can be generated using `pandoc` or `md-to-pdf`:

### Using md-to-pdf (recommended)

```bash
# Install md-to-pdf globally
npm install -g md-to-pdf

# Generate PDFs
md-to-pdf docs/TFG.md --dest docs/pdf/TFG.pdf --config-file docs/.md-to-pdf.config.js
md-to-pdf docs/Manual_Tecnico.md --dest docs/pdf/Manual_Tecnico.pdf
md-to-pdf docs/Manual_Usuario.md --dest docs/pdf/Manual_Usuario.pdf
```

### Using pandoc

```bash
# Install pandoc (https://pandoc.org/installing.html)

# Generate PDFs with TOC and page numbers
pandoc docs/TFG.md -o docs/pdf/TFG.pdf --toc -V geometry:top=2.5cm -V geometry:bottom=2.5cm -V geometry:right=2.5cm -V geometry:left=3cm -V linestretch=1.5
pandoc docs/Manual_Tecnico.md -o docs/pdf/Manual_Tecnico.pdf --toc --number-sections -V geometry:margin=2.5cm
pandoc docs/Manual_Usuario.md -o docs/pdf/Manual_Usuario.pdf --toc --number-sections -V geometry:margin=2.5cm
```

### Convenience script

```bash
# Generate all PDFs at once (requires md-to-pdf)
pnpm run docs:pdf
```

> Note: The `docs:pdf` script is defined in the root `package.json`. Ensure `md-to-pdf` is installed as a dev dependency or globally.

---

## Accessing API Documentation

The API serves documentation endpoints in development and test environments:

1. **Start the backend**:
   ```bash
   bash run_in_api.sh mix phx.server
   ```

2. **Available endpoints**:
   - GraphiQL UI: http://localhost:4000/graphiql
   - GraphQL SDL: http://localhost:4000/docs/graphql.sdl
   - GraphQL JSON: http://localhost:4000/docs/graphql.json
   - OpenAPI spec: http://localhost:4000/docs/openapi.json

3. **Production**: API documentation endpoints are disabled in production. Use the exported SDL/OpenAPI files from the repository instead.

---

## When to Write Here

These docs are for **human developers, examiners, and external integrators**. Write here when:
- A new developer needs to get the project running locally
- An examiner needs to evaluate the TFG deliverables
- An external team needs to integrate with the API
- The deployment process changes meaningfully

Specs and implementation details live in `.kiro/specs/`. Agent working memory lives in `CONTEXT.md`.
