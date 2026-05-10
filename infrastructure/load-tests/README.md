# ZENY Load Testing Infrastructure

Load tests for the ZENY platform using [k6](https://k6.io/) by Grafana Labs.

## Performance Targets

| Metric | Target | Source |
|--------|--------|--------|
| API p99 response time | < 300ms | Requirement 28.1 |
| Search response time | < 100ms | Requirement 56.6 |
| Concurrent users | 50,000 | Requirement 28.2 |

## Prerequisites

1. Install k6: https://k6.io/docs/get-started/installation/
2. Ensure the target environment is running and accessible
3. Configure environment variables (see below)

## Environment Variables

```bash
# Target API base URL
export K6_BASE_URL=http://localhost:4000
# Meilisearch URL (for direct search tests)
export K6_SEARCH_URL=http://localhost:7700
# Test user credentials (seeded in target environment)
export K6_TEST_EMAIL=loadtest@zeny.es
export K6_TEST_PASSWORD=LoadTest123!
```

## Test Scenarios

| Script | Description | Target |
|--------|-------------|--------|
| `scenarios/auth-flow.js` | Registration, login, token refresh | Auth under load |
| `scenarios/event-browsing.js` | Event listing, filtering, pagination | Read-heavy load |
| `scenarios/search.js` | Full-text search, filtered search | Search < 100ms |
| `scenarios/mixed-workload.js` | Combined realistic traffic pattern | 50k concurrent |

## Running Tests

### Quick smoke test (verify scripts work)

```bash
k6 run --env BASE_URL=http://localhost:4000 scenarios/auth-flow.js --iterations 10
```

### Individual scenario

```bash
k6 run --env BASE_URL=http://localhost:4000 scenarios/event-browsing.js
```

### Full load test (ramp to 50k)

```bash
k6 run --env BASE_URL=https://api.zeny.es scenarios/mixed-workload.js
```

### With HTML report output

```bash
k6 run --out json=results/run-$(date +%Y%m%d-%H%M%S).json scenarios/mixed-workload.js
```

## Ramp-Up Strategy

The mixed workload test uses a staged ramp-up:

1. **Warm-up** (2 min): 100 VUs — verify system stability
2. **Ramp 1** (5 min): 100 → 5,000 VUs
3. **Ramp 2** (5 min): 5,000 → 20,000 VUs
4. **Ramp 3** (5 min): 20,000 → 50,000 VUs
5. **Sustained** (10 min): Hold at 50,000 VUs
6. **Cool-down** (5 min): 50,000 → 0 VUs

## Interpreting Results

k6 outputs metrics including:
- `http_req_duration` — request latency (check p99)
- `http_req_failed` — error rate
- `vus` — active virtual users
- `iterations` — completed test iterations

### Pass/Fail Thresholds

Tests are configured with automatic thresholds:
- p99 response time < 300ms (API)
- p99 response time < 100ms (search)
- Error rate < 1%
- Successful request rate > 99%

## Results

Store results in `results/` directory (gitignored). Use the template at `results/TEMPLATE.md` to document findings.

## Troubleshooting

- **Connection refused**: Ensure target environment is running
- **Too many open files**: Increase ulimit (`ulimit -n 65536`)
- **k6 memory issues**: Run from a machine with sufficient RAM (16GB+ for 50k VUs)
- **Rate limiting triggered**: Disable rate limiting on the test environment or whitelist the load test IP
