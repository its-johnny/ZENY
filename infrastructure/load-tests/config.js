/**
 * Shared configuration for ZENY k6 load tests.
 *
 * Environment variables:
 *   BASE_URL   - API base URL (default: http://localhost:4000)
 *   SEARCH_URL - Meilisearch URL (default: http://localhost:7700)
 */

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:4000';
export const SEARCH_URL = __ENV.SEARCH_URL || 'http://localhost:7700';
export const GRAPHQL_URL = `${BASE_URL}/graphql`;

// Test user credentials (must be seeded in target environment)
export const TEST_USER = {
  email: __ENV.TEST_EMAIL || 'loadtest@zeny.es',
  password: __ENV.TEST_PASSWORD || 'LoadTest123!',
};

// Performance thresholds aligned with requirements
export const THRESHOLDS = {
  api: {
    'http_req_duration{type:api}': ['p(99)<300'],    // Req 28.1: p99 < 300ms
    'http_req_failed{type:api}': ['rate<0.01'],      // < 1% error rate
  },
  search: {
    'http_req_duration{type:search}': ['p(99)<100'], // Req 56.6: search < 100ms
    'http_req_failed{type:search}': ['rate<0.01'],
  },
  auth: {
    'http_req_duration{type:auth}': ['p(99)<300'],
    'http_req_failed{type:auth}': ['rate<0.01'],
  },
};

// Ramp-up stages for 50k concurrent users (Req 28.2)
export const FULL_LOAD_STAGES = [
  { duration: '2m', target: 100 },      // Warm-up
  { duration: '5m', target: 5000 },     // Ramp to 5k
  { duration: '5m', target: 20000 },    // Ramp to 20k
  { duration: '5m', target: 50000 },    // Ramp to 50k
  { duration: '10m', target: 50000 },   // Sustained peak
  { duration: '5m', target: 0 },        // Cool-down
];

// Lighter stages for individual scenario testing
export const SCENARIO_STAGES = [
  { duration: '1m', target: 50 },       // Warm-up
  { duration: '3m', target: 500 },      // Ramp
  { duration: '5m', target: 1000 },     // Sustained
  { duration: '2m', target: 0 },        // Cool-down
];

// Smoke test (quick validation)
export const SMOKE_STAGES = [
  { duration: '30s', target: 5 },
  { duration: '1m', target: 5 },
  { duration: '30s', target: 0 },
];

// GraphQL query templates
export const QUERIES = {
  login: `
    mutation Login($email: String!, $password: String!) {
      login(email: $email, password: $password) {
        accessToken
        refreshToken
        user { id email username }
      }
    }
  `,
  register: `
    mutation Register($email: String!, $password: String!, $username: String!) {
      register(email: $email, password: $password, username: $username) {
        accessToken
        refreshToken
        user { id email username }
      }
    }
  `,
  refreshToken: `
    mutation RefreshToken($refreshToken: String!) {
      refreshToken(refreshToken: $refreshToken) {
        accessToken
        refreshToken
      }
    }
  `,
  currentUser: `
    query CurrentUser {
      currentUser {
        id
        email
        username
        avatarUrl
      }
    }
  `,
  events: `
    query Events($first: Int, $after: String) {
      events(first: $first, after: $after) {
        edges {
          node {
            id
            title
            description
            startDate
            endDate
            visibility
            venue { id name address }
            company { id name }
          }
          cursor
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  `,
  event: `
    query Event($id: ID!) {
      event(id: $id) {
        id
        title
        description
        startDate
        endDate
        visibility
        category
        tags
        venue { id name address capacity }
        company { id name }
      }
    }
  `,
  searchEvents: `
    query SearchEvents($query: String!, $first: Int) {
      searchEvents(query: $query, first: $first) {
        edges {
          node {
            id
            title
            description
            startDate
            venue { name }
          }
        }
        pageInfo {
          hasNextPage
        }
      }
    }
  `,
};

// Common HTTP params for GraphQL requests
export function graphqlParams(query, variables = {}, token = null) {
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return {
    method: 'POST',
    url: GRAPHQL_URL,
    body: JSON.stringify({ query, variables }),
    headers,
  };
}
