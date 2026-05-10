/**
 * ZENY Load Test: Search
 *
 * Tests event search via GraphQL and direct Meilisearch under load.
 * Validates Requirement 56.6: search results within 100ms.
 *
 * Usage:
 *   k6 run --env BASE_URL=http://localhost:4000 scenarios/search.js
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import { GRAPHQL_URL, SEARCH_URL, QUERIES, SCENARIO_STAGES } from '../config.js';

// Custom metrics
const searchDuration = new Trend('search_duration', true);
const directSearchDuration = new Trend('direct_search_duration', true);
const searchErrors = new Counter('search_errors');
const searchSuccessRate = new Rate('search_success_rate');

export const options = {
  stages: SCENARIO_STAGES,
  thresholds: {
    'http_req_duration{type:search}': ['p(99)<100'],  // Req 56.6: < 100ms
    'http_req_failed{type:search}': ['rate<0.01'],
    search_duration: ['p(99)<100'],
    search_success_rate: ['rate>0.99'],
  },
  tags: { type: 'search' },
};

// Realistic search terms users might type
const SEARCH_TERMS = [
  'concert',
  'festival',
  'music',
  'rock',
  'electronic',
  'jazz',
  'teatro',
  'comedy',
  'sports',
  'basketball',
  'football',
  'conference',
  'workshop',
  'party',
  'DJ',
  'live',
  'Madrid',
  'Barcelona',
  'Valencia',
  'Sevilla',
  'summer',
  'night',
  'weekend',
  'free',
  'VIP',
];

// Partial search terms (simulating typeahead)
const PARTIAL_TERMS = [
  'con',
  'mus',
  'fes',
  'roc',
  'ele',
  'jaz',
  'tea',
  'com',
  'spo',
  'bas',
  'foo',
  'par',
  'liv',
  'mad',
  'bar',
];

function randomTerm() {
  return SEARCH_TERMS[Math.floor(Math.random() * SEARCH_TERMS.length)];
}

function randomPartial() {
  return PARTIAL_TERMS[Math.floor(Math.random() * PARTIAL_TERMS.length)];
}

export default function () {
  // Full-text search via GraphQL
  group('GraphQL Search', () => {
    const term = randomTerm();
    const payload = JSON.stringify({
      query: QUERIES.searchEvents,
      variables: { query: term, first: 20 },
    });

    const res = http.post(GRAPHQL_URL, payload, {
      headers: { 'Content-Type': 'application/json' },
      tags: { type: 'search', operation: 'graphqlSearch' },
    });

    searchDuration.add(res.timings.duration);

    const success = check(res, {
      'search status 200': (r) => r.status === 200,
      'search returns results': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.data && body.data.searchEvents;
        } catch {
          return false;
        }
      },
      'search p99 < 100ms': (r) => r.timings.duration < 100,
    });

    if (success) {
      searchSuccessRate.add(1);
    } else {
      searchSuccessRate.add(0);
      searchErrors.add(1);
    }
  });

  sleep(Math.random() * 2 + 1);

  // Typeahead simulation (rapid partial searches)
  group('Typeahead Search', () => {
    const partial = randomPartial();

    // Simulate typing: 3 chars, then 5 chars, then full term
    const queries = [
      partial,
      partial + randomTerm().slice(0, 2),
    ];

    for (const q of queries) {
      const payload = JSON.stringify({
        query: QUERIES.searchEvents,
        variables: { query: q, first: 10 },
      });

      const res = http.post(GRAPHQL_URL, payload, {
        headers: { 'Content-Type': 'application/json' },
        tags: { type: 'search', operation: 'typeahead' },
      });

      searchDuration.add(res.timings.duration);

      check(res, {
        'typeahead status 200': (r) => r.status === 200,
        'typeahead < 100ms': (r) => r.timings.duration < 100,
      });

      sleep(0.3); // Typing delay between keystrokes
    }
  });

  sleep(Math.random() + 0.5);

  // Direct Meilisearch query (bypasses API layer)
  group('Direct Meilisearch', () => {
    const term = randomTerm();
    const payload = JSON.stringify({
      q: term,
      limit: 20,
    });

    const res = http.post(`${SEARCH_URL}/indexes/events/search`, payload, {
      headers: { 'Content-Type': 'application/json' },
      tags: { type: 'search', operation: 'directSearch' },
    });

    directSearchDuration.add(res.timings.duration);

    check(res, {
      'direct search status 200': (r) => r.status === 200,
      'direct search has hits': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.hits !== undefined;
        } catch {
          return false;
        }
      },
      'direct search < 100ms': (r) => r.timings.duration < 100,
    });
  });

  sleep(Math.random() * 3 + 1); // 1-4s think time
}
