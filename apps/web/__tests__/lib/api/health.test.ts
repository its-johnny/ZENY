import { describe, expect, it } from '@jest/globals';
import { checkApiHealth, getApiHealthUrl, normalizeApiBaseUrl } from '../../../lib/api/health';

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
});
