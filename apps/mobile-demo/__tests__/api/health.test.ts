import { describe, expect, it } from '@jest/globals';
import {
  checkBackendHealth,
  parseApiCapabilities,
} from '../../lib/api/health';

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

describe('checkBackendHealth', () => {
  it('marks the backend online when /health returns a successful response', async () => {
    const fetcher = async () =>
      ({
        ok: true,
        status: 200,
        json: async () => ({
          capabilities: { demo_checkout: true },
        }),
      }) as Response;

    const result = await checkBackendHealth('http://localhost:4000/health', fetcher);

    expect(result.status).toBe('online');
    expect(result.capabilities.demoCheckout).toBe(true);
  });

  it('parses capabilities even when /health returns 503', async () => {
    const fetcher = async () =>
      ({
        ok: false,
        status: 503,
        json: async () => ({
          capabilities: { demo_checkout: true },
        }),
      }) as Response;

    const result = await checkBackendHealth('http://localhost:4000/health', fetcher);

    expect(result.status).toBe('offline');
    expect(result.capabilities.demoCheckout).toBe(true);
  });

  it('marks the backend offline when /health is unreachable', async () => {
    const fetcher = async () => {
      throw new TypeError('fetch failed');
    };

    const result = await checkBackendHealth('http://localhost:4000/health', fetcher);

    expect(result.status).toBe('offline');
    expect(result.capabilities.demoCheckout).toBe(false);
  });
});
