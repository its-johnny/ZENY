import { Page, request as playwrightRequest } from '@playwright/test';

const API_URL = process.env.API_URL || 'http://localhost:4000';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    username: string;
    globalRole: string;
  };
}

/**
 * Generate a unique identifier safe for use in emails and usernames.
 * Combines timestamp + random suffix to avoid collisions across parallel workers.
 */
export function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function graphqlRequest(query: string, variables?: Record<string, unknown>) {
  const ctx = await playwrightRequest.newContext();
  const res = await ctx.post(`${API_URL}/graphql`, {
    headers: { 'Content-Type': 'application/json' },
    data: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  await ctx.dispose();
  return body;
}

/**
 * Register a new user via the GraphQL API.
 * If the email/username is already taken (e.g. test retry), falls back to login
 * with the same credentials — but only when the error clearly indicates a
 * uniqueness conflict. Any other error is re-thrown.
 */
export async function registerUser(input: {
  email: string;
  username: string;
  password: string;
}): Promise<AuthTokens> {
  const body = await graphqlRequest(
    `
      mutation Register($input: RegisterInput!) {
        register(input: $input) {
          accessToken
          refreshToken
          user { id email username globalRole }
        }
      }
    `,
    { input },
  );

  if (body.errors) {
    const msg: string = body.errors[0]?.message ?? '';
    // "has already been taken" is the Ecto uniqueness message.
    const isConflict =
      msg.includes('already') || msg.includes('taken') || msg.includes('exist');
    if (isConflict) {
      return loginUser({ email: input.email, password: input.password });
    }
    throw new Error(`registerUser failed: ${msg}`);
  }

  return body.data.register;
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthTokens> {
  const body = await graphqlRequest(
    `
      mutation Login($input: LoginInput!) {
        login(input: $input) {
          accessToken
          refreshToken
          user { id email username globalRole }
        }
      }
    `,
    { input },
  );

  if (body.errors) {
    throw new Error(`loginUser failed: ${body.errors[0].message}`);
  }

  return body.data.login;
}

/**
 * Seed auth state for the web app (port 3000).
 * Sets the Zustand store key in localStorage and plants the httpOnly
 * refresh-token cookie via the /api/auth/set-refresh route.
 */
export async function seedWebAuth(page: Page, tokens: AuthTokens) {
  // Navigate to the app root so localStorage and cookies are scoped correctly.
  await page.goto('/');
  await page.evaluate(
    (data: { accessToken: string; user: AuthTokens['user'] }) => {
      localStorage.setItem('zeny_auth', JSON.stringify(data));
    },
    { accessToken: tokens.accessToken, user: tokens.user },
  );
  await page.request.post('/api/auth/set-refresh', {
    data: { refreshToken: tokens.refreshToken },
  });
}

/**
 * Seed auth state for the backoffice app (port 3001).
 * Identical flow to seedWebAuth — the page's baseURL is already set to the
 * backoffice origin by the Playwright project config.
 */
export async function seedBackofficeAuth(page: Page, tokens: AuthTokens) {
  await page.goto('/');
  await page.evaluate(
    (data: { accessToken: string; user: AuthTokens['user'] }) => {
      localStorage.setItem('zeny_auth', JSON.stringify(data));
    },
    { accessToken: tokens.accessToken, user: tokens.user },
  );
  await page.request.post('/api/auth/set-refresh', {
    data: { refreshToken: tokens.refreshToken },
  });
}
