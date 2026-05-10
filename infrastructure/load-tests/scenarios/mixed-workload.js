/**
 * ZENY Load Test: Mixed Workload (Full Load)
 *
 * Simulates realistic traffic patterns with 50,000 concurrent users.
 * Combines auth, browsing, and search in proportions matching real usage.
 *
 * Traffic distribution:
 *   - 60% Event browsing (read-heavy)
 *   - 25% Search
 *   - 10% Authentication (login/refresh)
 *   - 5%  Profile/authenticated actions
 *
 * Validates:
 *   - Requirement 28.1: p99 API response < 300ms
 *   - Requirement 28.2: 50,000 concurrent users
 *   - Requirement 56.6: search < 100ms
 *
 * Usage:
 *   k6 run --env BASE_URL=https://api.zeny.es scenarios/mixed-workload.js
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import { SharedArray } from 'k6/data';
import {
  GRAPHQL_URL,
  TEST_USER,
  QUERIES,
  FULL_LOAD_STAGES,
  THRESHOLDS,
} from '../config.js';

// Custom metrics
const apiDuration = new Trend('api_response_duration', true);
const searchResponseDuration = new Trend('search_response_duration', true);
const overallErrors = new Counter('overall_errors');
const overallSuccessRate = new Rate('overall_success_rate');

export const options = {
  stages: FULL_LOAD_STAGES,
  thresholds: {
    // Req 28.1: p99 < 300ms for API
    'http_req_duration{type:api}': ['p(99)<300'],
    // Req 56.6: search < 100ms
    'http_req_duration{type:search}': ['p(99)<100'],
    // Auth within API threshold
    'http_req_duration{type:auth}': ['p(99)<300'],
    // Error rates
    'http_req_failed': ['rate<0.01'],
    overall_success_rate: ['rate>0.99'],
  },
};

// Search terms for variety
const SEARCH_TERMS = [
  'concert', 'festival', 'music', 'rock', 'electronic',
  'jazz', 'teatro', 'comedy', 'sports', 'conference',
  'workshop', 'party', 'DJ', 'live', 'Madrid',
  'Barcelona', 'Valencia', 'summer', 'night', 'VIP',
];

function randomSearch() {
  return SEARCH_TERMS[Math.floor(Math.random() * SEARCH_TERMS.length)];
}

function doLogin() {
  const payload = JSON.stringify({
    query: QUERIES.login,
    variables: {
      email: TEST_USER.email,
      password: TEST_USER.password,
    },
  });

  const res = http.post(GRAPHQL_URL, payload, {
    headers: { 'Content-Type': 'application/json' },
    tags: { type: 'auth', operation: 'login' },
  });

  apiDuration.add(res.timings.duration);

  const success = check(res, {
    'login ok': (r) => r.status === 200,
  });

  if (success) {
    overallSuccessRate.add(1);
    try {
      const body = JSON.parse(res.body);
      if (body.data && body.data.login) {
        return {
          accessToken: body.data.login.accessToken,
          refreshToken: body.data.login.refreshToken,
        };
      }
    } catch {
      // fall through
    }
  } else {
    overallSuccessRate.add(0);
    overallErrors.add(1);
  }

  return null;
}

function doEventBrowse(token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const payload = JSON.stringify({
    query: QUERIES.events,
    variables: { first: 20 },
  });

  const res = http.post(GRAPHQL_URL, payload, {
    headers,
    tags: { type: 'api', operation: 'eventList' },
  });

  apiDuration.add(res.timings.duration);

  const success = check(res, {
    'browse ok': (r) => r.status === 200,
    'browse < 300ms': (r) => r.timings.duration < 300,
  });

  if (success) {
    overallSuccessRate.add(1);
  } else {
    overallSuccessRate.add(0);
    overallErrors.add(1);
  }
}

function doSearch() {
  const term = randomSearch();
  const payload = JSON.stringify({
    query: QUERIES.searchEvents,
    variables: { query: term, first: 20 },
  });

  const res = http.post(GRAPHQL_URL, payload, {
    headers: { 'Content-Type': 'application/json' },
    tags: { type: 'search', operation: 'search' },
  });

  searchResponseDuration.add(res.timings.duration);

  const success = check(res, {
    'search ok': (r) => r.status === 200,
    'search < 100ms': (r) => r.timings.duration < 100,
  });

  if (success) {
    overallSuccessRate.add(1);
  } else {
    overallSuccessRate.add(0);
    overallErrors.add(1);
  }
}

function doProfileView(token) {
  if (!token) return;

  const payload = JSON.stringify({
    query: QUERIES.currentUser,
  });

  const res = http.post(GRAPHQL_URL, payload, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    tags: { type: 'api', operation: 'profile' },
  });

  apiDuration.add(res.timings.duration);

  const success = check(res, {
    'profile ok': (r) => r.status === 200,
  });

  if (success) {
    overallSuccessRate.add(1);
  } else {
    overallSuccessRate.add(0);
    overallErrors.add(1);
  }
}

function doTokenRefresh(refreshToken) {
  if (!refreshToken) return null;

  const payload = JSON.stringify({
    query: QUERIES.refreshToken,
    variables: { refreshToken },
  });

  const res = http.post(GRAPHQL_URL, payload, {
    headers: { 'Content-Type': 'application/json' },
    tags: { type: 'auth', operation: 'refresh' },
  });

  apiDuration.add(res.timings.duration);

  check(res, {
    'refresh ok': (r) => r.status === 200,
  });

  try {
    const body = JSON.parse(res.body);
    if (body.data && body.data.refreshToken) {
      return body.data.refreshToken.accessToken;
    }
  } catch {
    // ignore
  }
  return null;
}

export default function () {
  // Determine action based on traffic distribution
  const roll = Math.random();
  let tokens = null;

  if (roll < 0.10) {
    // 10% — Authentication flow
    group('Auth Flow', () => {
      tokens = doLogin();
      sleep(1);
      if (tokens) {
        doTokenRefresh(tokens.refreshToken);
      }
    });
  } else if (roll < 0.35) {
    // 25% — Search
    group('Search Flow', () => {
      doSearch();
      sleep(0.5);
      doSearch(); // Users often refine searches
    });
  } else if (roll < 0.40) {
    // 5% — Profile/authenticated actions
    group('Profile Flow', () => {
      tokens = doLogin();
      if (tokens) {
        sleep(0.5);
        doProfileView(tokens.accessToken);
      }
    });
  } else {
    // 60% — Event browsing
    group('Browse Flow', () => {
      doEventBrowse(null); // First page (unauthenticated)
      sleep(2);
      doEventBrowse(null); // Second page
      sleep(1);
      doSearch(); // Some browsers also search
    });
  }

  // Think time between iterations (simulates real user behavior)
  sleep(Math.random() * 5 + 2); // 2-7s
}
