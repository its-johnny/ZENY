# Performance Testing Documentation

This document describes the ZENY platform load testing methodology, available scripts, how to run them locally, and expected performance characteristics.

## Performance Targets

From the spec (Requirements 28.1, 28.2):

| Metric | Target | Requirement |
|--------|--------|-------------|
| API p99 response time | < 300ms | 28.1 |
| Search p99 response time | < 100ms | 56.6 |
| Concurrent users at peak | 50,000 | 28.2 |
| Error rate | < 1% | — |
| Online ticket validation | < 100ms p99 | Platform target |
| Offline ticket validation | < 50ms | Platform target |

## Load Testing Tool

We use [k6](https://k6.io/) by Grafana Labs — an open-source load testing tool written in Go with JavaScript scripting. k6 was chosen because:

- Low resource footprint per virtual user (VU)
- Native support for thresholds and pass/fail criteria
- JavaScript ES6 scripting (familiar to the team)
- Built-in metrics and JSON output for analysis
- No JVM overhead (unlike JMeter/Gatling)

### Installation

```bash
# macOS
brew install k6

# Windows (winget)
winget install k6 --source winget

# Linux (Debian/Ubuntu)
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg \
  --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D68
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | \
  sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update && sudo apt-get install k6

# Docker
docker run --rm -i grafana/k6 run - <script.js
```

## Test Scripts

All scripts live in `infrastructure/load-tests/`:

```
infrastructure/load-tests/
├── config.js                    # Shared config, thresholds, GraphQL queries
├── run.sh                       # Runner script with presets
├── package.json                 # npm scripts for convenience
├── scenarios/
│   ├── auth-flow.js             # Login, token refresh, authenticated requests
│   ├── event-browsing.js        # Event listing, pagination, detail views
│   ├── search.js                # Full-text search, typeahead, direct Meilisearch
│   └── mixed-workload.js        # Combined realistic traffic (50k VU target)
└── results/                     # Output directory (gitignored)
```

### Scenario Details

#### `auth-flow.js`
Simulates the authentication lifecycle: login via GraphQL mutation, make an authenticated request (`currentUser`), then refresh the token. Validates that auth operations stay under 300ms p99.

#### `event-browsing.js`
Simulates a user browsing published events: list first page (20 items), paginate, then view a random event detail. This is the most common user flow (60% of traffic).

#### `search.js`
Tests both GraphQL search and direct Meilisearch queries. Includes typeahead simulation (rapid partial queries). Validates the 100ms p99 search target.

#### `mixed-workload.js`
The full load test combining all flows with realistic traffic distribution:
- 60% event browsing (read-heavy)
- 25% search
- 10% authentication (login + refresh)
- 5% profile/authenticated actions

Uses staged ramp-up to 50,000 VUs over 32 minutes total.

## Running Locally (Scaled Down)

For local development and TFG demo purposes, running 50,000 VUs on a laptop is not feasible. Use these scaled-down profiles instead.

### Prerequisites

1. k6 installed (see above)
2. Local environment running:
   ```bash
   docker compose -f infrastructure/docker/docker-compose.yml up -d
   bash run_in_api.sh mix phx.server
   ```
3. Database seeded with test data:
   ```bash
   bash run_in_api.sh mix ecto.setup
   ```
4. Load test user seeded: `loadtest@zeny.es` / `LoadTest123!`

### Smoke Test (Quick Validation)

Verifies scripts work correctly with minimal load. Good for CI or pre-demo checks.

```bash
cd infrastructure/load-tests
bash run.sh smoke
```

This runs each scenario with 2 VUs and 10 iterations — completes in under 2 minutes.

### Individual Scenario (Moderate Load)

Each scenario uses `SCENARIO_STAGES` by default:
- 1 min warm-up → 50 VUs
- 3 min ramp → 500 VUs
- 5 min sustained → 1,000 VUs
- 2 min cool-down → 0

```bash
# Auth flow
bash run.sh auth

# Event browsing
bash run.sh browse

# Search
bash run.sh search
```

### Laptop-Friendly Load Profile

For a local NAS or laptop deployment, override stages with a lighter profile:

```bash
# ~100 VUs sustained (reasonable for a single machine)
k6 run \
  --env BASE_URL=http://localhost:4000 \
  --stage "30s:10,2m:100,5m:100,1m:0" \
  scenarios/mixed-workload.js
```

### Full Load Test (Production/Cloud Only)

Only run this against a properly provisioned environment (AWS, dedicated hardware):

```bash
bash run.sh full
```

This ramps to 50,000 VUs and requires:
- 16GB+ RAM on the load generator
- `ulimit -n 65536` (open file descriptors)
- Rate limiting disabled on the target
- Dedicated network (not shared WiFi)

## Expected Performance Characteristics

### Local Laptop (Development)

Tested on: Intel i7/Ryzen 7, 16GB RAM, SSD, Docker Desktop, single Phoenix instance.

| Scenario | VUs | Expected p50 | Expected p99 | Notes |
|----------|-----|-------------|-------------|-------|
| Auth (login) | 50 | 30–80ms | 150–250ms | bcrypt dominates |
| Auth (refresh) | 50 | 5–20ms | 30–80ms | Token validation only |
| Event listing | 100 | 10–40ms | 50–150ms | Ecto + Postgres |
| Event detail | 100 | 5–25ms | 30–100ms | Single record fetch |
| Search (GraphQL) | 100 | 15–50ms | 40–120ms | Meilisearch + API layer |
| Search (direct) | 100 | 3–15ms | 10–40ms | Meilisearch only |

**Key observations for local deployment:**
- bcrypt (cost 12) adds ~80ms per login — this is expected and acceptable for security
- Postgres connection pool (default 10) becomes the bottleneck above ~200 VUs
- Meilisearch is extremely fast locally; the API layer adds 10–30ms overhead
- Docker Desktop networking adds ~5ms latency vs native

### NAS Deployment (TFG Demo Target)

Expected hardware: Intel N100/i3, 8–16GB RAM, SSD, Docker Compose stack.

| Scenario | VUs | Expected p50 | Expected p99 | Notes |
|----------|-----|-------------|-------------|-------|
| Auth (login) | 20 | 50–120ms | 200–350ms | CPU-bound bcrypt |
| Auth (refresh) | 20 | 8–30ms | 40–100ms | Light |
| Event listing | 50 | 15–60ms | 80–200ms | Acceptable |
| Event detail | 50 | 8–35ms | 40–120ms | Acceptable |
| Search (GraphQL) | 50 | 20–70ms | 60–150ms | Within target |
| Search (direct) | 50 | 5–20ms | 15–50ms | Well within target |

**NAS-specific considerations:**
- Lower CPU means bcrypt is slower — consider reducing cost to 10 for demo only
- Memory pressure from Docker containers limits concurrent connections
- Realistic demo load is 5–20 concurrent users, well within NAS capacity
- SSD is critical; HDD would significantly degrade Postgres and Meilisearch

### Production (AWS Target)

Target: ECS Fargate, RDS Postgres, ElastiCache Redis, 3+ API instances behind ALB.

| Scenario | VUs | Expected p50 | Expected p99 | Target |
|----------|-----|-------------|-------------|--------|
| Auth (login) | 50,000 | 40–100ms | < 300ms | ✓ 28.1 |
| Auth (refresh) | 50,000 | 5–15ms | < 50ms | ✓ |
| Event listing | 50,000 | 10–30ms | < 300ms | ✓ 28.1 |
| Event detail | 50,000 | 5–20ms | < 100ms | ✓ |
| Search | 50,000 | 10–30ms | < 100ms | ✓ 56.6 |

## Thresholds and Pass/Fail

k6 scripts include automatic thresholds. A test run exits with code 99 if thresholds are breached:

```javascript
// From config.js
thresholds: {
  'http_req_duration{type:api}':    ['p(99)<300'],  // Req 28.1
  'http_req_duration{type:search}': ['p(99)<100'],  // Search target
  'http_req_duration{type:auth}':   ['p(99)<300'],  // Auth within API target
  'http_req_failed':                ['rate<0.01'],  // < 1% errors
}
```

## Ramp-Up Strategy (Full Load)

The mixed workload uses staged ramp-up to avoid overwhelming the system:

```
Phase 1: Warm-up     (2 min)  →    100 VUs   — verify stability
Phase 2: Ramp 1      (5 min)  →  5,000 VUs   — initial scaling
Phase 3: Ramp 2      (5 min)  → 20,000 VUs   — mid-range load
Phase 4: Ramp 3      (5 min)  → 50,000 VUs   — peak target
Phase 5: Sustained   (10 min) →  50,000 VUs   — hold at peak
Phase 6: Cool-down   (5 min)  →      0 VUs   — graceful drain
```

Total duration: ~32 minutes.

## Interpreting Results

k6 outputs a summary at the end of each run. Key metrics to check:

```
http_req_duration...........: avg=45ms  min=3ms  med=35ms  max=890ms  p(90)=120ms  p(95)=180ms  p(99)=280ms
http_req_failed.............: 0.23%  ✓ 4521  ✗ 1965432
iterations..................: 245000  7500/s
vus.........................: 50000   min=0    max=50000
```

### What to look for:
- **p99 < 300ms** for API requests (Req 28.1)
- **p99 < 100ms** for search requests
- **Error rate < 1%** across all requests
- **No connection errors** (indicates resource exhaustion)
- **Consistent throughput** during sustained phase (no degradation)

### Common failure patterns:
| Symptom | Likely Cause | Fix |
|---------|-------------|-----|
| p99 spikes during ramp | Connection pool exhaustion | Increase pool size |
| Errors at high VU count | File descriptor limit | `ulimit -n 65536` |
| Search latency > 100ms | Meilisearch memory pressure | Increase RAM allocation |
| Login latency > 500ms | bcrypt CPU saturation | Scale horizontally |
| Timeouts at 50k VUs | Network/OS limits | Tune kernel params |

## Output and Reporting

Results are saved to `infrastructure/load-tests/results/` (gitignored):

```bash
results/
├── auth-20240115-143022.json
├── browse-20240115-143522.json
├── search-20240115-144022.json
└── mixed-workload-20240115-144522.json
```

To generate an HTML report from JSON output:

```bash
# Using k6-reporter (npm package)
npx k6-reporter results/mixed-workload-*.json

# Or use Grafana k6 Cloud for real-time dashboards
k6 cloud scenarios/mixed-workload.js
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `BASE_URL` | `http://localhost:4000` | API target URL |
| `SEARCH_URL` | `http://localhost:7700` | Meilisearch URL |
| `TEST_EMAIL` | `loadtest@zeny.es` | Test user email |
| `TEST_PASSWORD` | `LoadTest123!` | Test user password |

## CI Integration

For automated performance regression detection, add to CI pipeline:

```yaml
# .github/workflows/performance.yml (example)
- name: Run smoke tests
  run: |
    cd infrastructure/load-tests
    k6 run --env BASE_URL=${{ secrets.STAGING_URL }} \
      --iterations 50 --vus 10 \
      scenarios/auth-flow.js
```

## References

- [k6 Documentation](https://k6.io/docs/)
- [k6 Thresholds](https://k6.io/docs/using-k6/thresholds/)
- [ZENY Requirement 28: Performance Requirements](../.kiro/specs/core-platform-foundation/requirements.md)
- [Load Test Scripts](../infrastructure/load-tests/)
- [NAS Deployment Guide](./NAS_DEPLOYMENT.md)
