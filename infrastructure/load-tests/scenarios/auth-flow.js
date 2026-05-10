/**
 * ZENY Load Test: Authentication Flows
 *
 * Tests login, token refresh, and authenticated requests under load.
 * Validates Requirement 28.2: system handles 50,000 concurrent users.
 *
 * Usage:
 *   k6 run --env BASE_URL=http://localhost:4000 scenarios/auth-flow.js
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import { GRAPHQL_URL, TEST_USER, QUERIES, SCENARIO_STAGES, graphqlParams } from '../config.js';

// Custom metrics
const loginDuration = new Trend('login_duration', true);
const refreshDuration = new Trend('refresh_duration', true);
const authErrors = new Counter('auth_errors');
const authSuccessRate = new Rate('auth_success_rate');

export const options = {
  stages: SCENARIO_STAGES,
  thresholds: {
    'http_req_duration{type:auth}': ['p(99)<300'],  // Req 28.1
    'http_req_failed{type:auth}': ['rate<0.01'],
    login_duration: ['p(99)<300'],
    refresh_duration: ['p(99)<300'],
    auth_success_rate: ['rate>0.99'],
  },
  tags: { type: 'auth' },
};

export default function () {
  let accessToken = null;
  let refreshToken = null;

  // Login flow
  group('Login', () => {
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

    loginDuration.add(res.timings.duration);

    const success = check(res, {
      'login status 200': (r) => r.status === 200,
      'login returns tokens': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.data && body.data.login && body.data.login.accessToken;
        } catch {
          return false;
        }
      },
      'login no errors': (r) => {
        try {
          const body = JSON.parse(r.body);
          return !body.errors;
        } catch {
          return false;
        }
      },
    });

    if (success) {
      authSuccessRate.add(1);
      const body = JSON.parse(res.body);
      accessToken = body.data.login.accessToken;
      refreshToken = body.data.login.refreshToken;
    } else {
      authSuccessRate.add(0);
      authErrors.add(1);
    }
  });

  sleep(1);

  // Authenticated request
  if (accessToken) {
    group('Authenticated Request', () => {
      const payload = JSON.stringify({
        query: QUERIES.currentUser,
      });

      const res = http.post(GRAPHQL_URL, payload, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        tags: { type: 'auth', operation: 'currentUser' },
      });

      check(res, {
        'currentUser status 200': (r) => r.status === 200,
        'currentUser returns data': (r) => {
          try {
            const body = JSON.parse(r.body);
            return body.data && body.data.currentUser;
          } catch {
            return false;
          }
        },
      });
    });

    sleep(0.5);
  }

  // Token refresh flow
  if (refreshToken) {
    group('Token Refresh', () => {
      const payload = JSON.stringify({
        query: QUERIES.refreshToken,
        variables: { refreshToken },
      });

      const res = http.post(GRAPHQL_URL, payload, {
        headers: { 'Content-Type': 'application/json' },
        tags: { type: 'auth', operation: 'refresh' },
      });

      refreshDuration.add(res.timings.duration);

      const success = check(res, {
        'refresh status 200': (r) => r.status === 200,
        'refresh returns new tokens': (r) => {
          try {
            const body = JSON.parse(r.body);
            return body.data && body.data.refreshToken && body.data.refreshToken.accessToken;
          } catch {
            return false;
          }
        },
      });

      if (success) {
        authSuccessRate.add(1);
      } else {
        authSuccessRate.add(0);
        authErrors.add(1);
      }
    });
  }

  sleep(Math.random() * 2 + 1); // 1-3s think time
}
