/**
 * ZENY Load Test: Event Browsing
 *
 * Tests event listing, pagination, and detail views under load.
 * Simulates typical user browsing behavior.
 * Validates Requirement 28.1: p99 < 300ms, Requirement 28.2: 50k concurrent.
 *
 * Usage:
 *   k6 run --env BASE_URL=http://localhost:4000 scenarios/event-browsing.js
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import { GRAPHQL_URL, TEST_USER, QUERIES, SCENARIO_STAGES } from '../config.js';

// Custom metrics
const listDuration = new Trend('event_list_duration', true);
const detailDuration = new Trend('event_detail_duration', true);
const browseErrors = new Counter('browse_errors');
const browseSuccessRate = new Rate('browse_success_rate');

export const options = {
  stages: SCENARIO_STAGES,
  thresholds: {
    'http_req_duration{type:api}': ['p(99)<300'],  // Req 28.1
    'http_req_failed{type:api}': ['rate<0.01'],
    event_list_duration: ['p(99)<300'],
    event_detail_duration: ['p(99)<300'],
    browse_success_rate: ['rate>0.99'],
  },
  tags: { type: 'api' },
};

// Login once per VU to get a token
export function setup() {
  const payload = JSON.stringify({
    query: QUERIES.login,
    variables: {
      email: TEST_USER.email,
      password: TEST_USER.password,
    },
  });

  const res = http.post(GRAPHQL_URL, payload, {
    headers: { 'Content-Type': 'application/json' },
  });

  try {
    const body = JSON.parse(res.body);
    if (body.data && body.data.login) {
      return { token: body.data.login.accessToken };
    }
  } catch (e) {
    // Fall through — tests will run without auth (public events only)
  }

  return { token: null };
}

export default function (data) {
  const headers = { 'Content-Type': 'application/json' };
  if (data.token) {
    headers['Authorization'] = `Bearer ${data.token}`;
  }

  let eventIds = [];

  // Browse event listings (paginated)
  group('Event Listing', () => {
    const payload = JSON.stringify({
      query: QUERIES.events,
      variables: { first: 20 },
    });

    const res = http.post(GRAPHQL_URL, payload, {
      headers,
      tags: { type: 'api', operation: 'eventList' },
    });

    listDuration.add(res.timings.duration);

    const success = check(res, {
      'event list status 200': (r) => r.status === 200,
      'event list returns edges': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.data && body.data.events && Array.isArray(body.data.events.edges);
        } catch {
          return false;
        }
      },
      'event list p99 < 300ms': (r) => r.timings.duration < 300,
    });

    if (success) {
      browseSuccessRate.add(1);
      try {
        const body = JSON.parse(res.body);
        eventIds = body.data.events.edges.map((e) => e.node.id);
      } catch {
        // ignore
      }
    } else {
      browseSuccessRate.add(0);
      browseErrors.add(1);
    }
  });

  sleep(Math.random() * 2 + 1); // Simulate reading time

  // Paginate to next page
  group('Event Pagination', () => {
    const payload = JSON.stringify({
      query: QUERIES.events,
      variables: { first: 20, after: 'cursor_placeholder' },
    });

    const res = http.post(GRAPHQL_URL, payload, {
      headers,
      tags: { type: 'api', operation: 'eventPaginate' },
    });

    listDuration.add(res.timings.duration);

    check(res, {
      'pagination status 200': (r) => r.status === 200,
    });
  });

  sleep(Math.random() + 0.5);

  // View event detail
  if (eventIds.length > 0) {
    group('Event Detail', () => {
      const randomId = eventIds[Math.floor(Math.random() * eventIds.length)];

      const payload = JSON.stringify({
        query: QUERIES.event,
        variables: { id: randomId },
      });

      const res = http.post(GRAPHQL_URL, payload, {
        headers,
        tags: { type: 'api', operation: 'eventDetail' },
      });

      detailDuration.add(res.timings.duration);

      const success = check(res, {
        'event detail status 200': (r) => r.status === 200,
        'event detail returns data': (r) => {
          try {
            const body = JSON.parse(r.body);
            return body.data && body.data.event && body.data.event.id;
          } catch {
            return false;
          }
        },
        'event detail p99 < 300ms': (r) => r.timings.duration < 300,
      });

      if (success) {
        browseSuccessRate.add(1);
      } else {
        browseSuccessRate.add(0);
        browseErrors.add(1);
      }
    });
  }

  sleep(Math.random() * 3 + 2); // 2-5s think time between pages
}
