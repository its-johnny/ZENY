# Load Test Results — [DATE]

## Test Environment

| Parameter | Value |
|-----------|-------|
| Target URL | |
| Environment | staging / production |
| k6 version | |
| Test machine | |
| Test duration | |
| Max VUs | |

## Summary

| Metric | Target | Actual | Pass/Fail |
|--------|--------|--------|-----------|
| API p99 response time | < 300ms | | |
| Search p99 response time | < 100ms | | |
| Max concurrent users | 50,000 | | |
| Error rate | < 1% | | |
| Successful requests | > 99% | | |

## Scenario Results

### Authentication Flow

| Metric | Value |
|--------|-------|
| Login p50 | |
| Login p95 | |
| Login p99 | |
| Token refresh p99 | |
| Auth error rate | |
| Total auth requests | |

### Event Browsing

| Metric | Value |
|--------|-------|
| Event list p50 | |
| Event list p95 | |
| Event list p99 | |
| Event detail p99 | |
| Browse error rate | |
| Total browse requests | |

### Search

| Metric | Value |
|--------|-------|
| GraphQL search p50 | |
| GraphQL search p95 | |
| GraphQL search p99 | |
| Direct Meilisearch p99 | |
| Search error rate | |
| Total search requests | |

### Mixed Workload (Full Load)

| Metric | Value |
|--------|-------|
| Overall p50 | |
| Overall p95 | |
| Overall p99 | |
| Peak VUs reached | |
| Total requests | |
| Requests/sec (peak) | |
| Data received | |
| Data sent | |

## Bottlenecks Identified

| # | Component | Issue | Impact | Severity |
|---|-----------|-------|--------|----------|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

## Fixes Applied

| # | Bottleneck | Fix | Result |
|---|-----------|-----|--------|
| 1 | | | |
| 2 | | | |

## Observations

- 
- 
- 

## Recommendations

- 
- 
- 

## Raw Data

- k6 JSON output: `results/run-[timestamp].json`
- Grafana dashboard: [link if applicable]
- APM traces: [link if applicable]

## Sign-off

| Role | Name | Date |
|------|------|------|
| Engineer | | |
| Reviewer | | |
