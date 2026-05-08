import { Page, request } from '@playwright/test';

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

export async function graphqlRequest(query: string, variables?: Record<string, unknown>) {
  const ctx = await request.newContext();
  const res = await ctx.post(`${API_URL}/graphql`, {
    headers: { 'Content-Type': 'application/json' },
    data: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  await ctx.dispose();
  return body;
}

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
    throw new Error(body.errors[0].message);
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
    throw new Error(body.errors[0].message);
  }
  return body.data.login;
}

export async function seedWebAuth(page: Page, tokens: AuthTokens) {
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
