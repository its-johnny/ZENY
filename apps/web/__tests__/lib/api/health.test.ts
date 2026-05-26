import { describe, expect, it } from '@jest/globals';
import {
  checkApiHealth,
  checkApiHealthWithRetry,
  fetchApiHealthSnapshot,
  getApiHealthUrl,
  normalizeApiBaseUrl,
  parseApiCapabilities,
} from '../../../lib/api/health';

describe('normalizeApiBaseUrl', () => {
  it('defaults to the local Phoenix API when no URL is configured', () => {
    expect(normalizeApiBaseUrl()).toBe('http://localhost:4000');
  });

  it('removes a trailing GraphQL path from NEXT_PUBLIC_API_URL', () => {
    expect(normalizeApiBaseUrl('http://localhost:4000/graphql')).toBe('http://localhost:4000');
  });

  it('builds the health endpoint without duplicating path segments', () => {
    expect(getApiHealthUrl('http://localhost:4000/graphql')).toBe('http://localhost:4000/health');
  });
});

describe('parseApiCapabilities', () => {
  it('reads demo_checkout from the health payload', () => {
    expect(
      parseApiCapabilities({
        capabilities: { demo_checkout: true },
      }).demoCheckout,
    ).toBe(true);
  });

  it('defaults to false when capabilities are missing', () => {
    expect(parseApiCapabilities({ status: 'healthy' }).demoCheckout).toBe(false);
  });
});

describe('fetchApiHealthSnapshot', () => {
  it('parses capabilities even when the health endpoint returns 503', async () => {
    const fetcher = async () =>
      ({
        ok: false,
        status: 503,
        json: async () => ({
          capabilities: { demo_checkout: true },
          services: { api: { status: 'healthy' } },
        }),
      }) as Response;

    const snapshot = await fetchApiHealthSnapshot('http://localhost:4000/health', fetcher);

    expect(snapshot.result.status).toBe('offline');
    expect(snapshot.capabilities.demoCheckout).toBe(true);
  });
});

describe('checkApiHealth', () => {
  it('reports online when the health endpoint responds with 2xx', async () => {
    const fetcher = async () => ({ ok: true, status: 200 } as Response);

    await expect(checkApiHealth('http://localhost:4000/health', fetcher)).resolves.toEqual(
      expect.objectContaining({ status: 'online', statusCode: 200 }),
    );
  });

  it('reports offline when the health endpoint is unavailable', async () => {
    const fetcher = async () => {
      throw new TypeError('fetch failed');
    };

    const result = await checkApiHealth('http://localhost:4000/health', fetcher);

    expect(result.status).toBe('offline');
    expect(result.reason).toContain('fetch failed');
  });

  it('maps AbortError to a friendly timeout message', async () => {
    const fetcher = async () => {
      const error = new Error('signal is aborted without reason');
      error.name = 'AbortError';
      throw error;
    };

    const result = await checkApiHealth('http://localhost:4000/health', fetcher, 50);

    expect(result.status).toBe('offline');
    expect(result.reason).toBe('Tiempo de espera agotado');
  });
});

describe('checkApiHealthWithRetry', () => {
  it('retries once when the first attempt fails', async () => {
    let attempts = 0;
    const fetcher = async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new TypeError('fetch failed');
      }
      return { ok: true, status: 200 } as Response;
    };

    const result = await checkApiHealthWithRetry('http://localhost:4000/health', fetcher);

    expect(attempts).toBe(2);
    expect(result.status).toBe('online');
  });
});
