import { describe, expect, it } from '@jest/globals';
import { checkBackendHealth } from '../../lib/api/health';

describe('checkBackendHealth', () => {
  it('marks the backend online when /health returns a successful response', async () => {
    let requestedUrl = '';
    const fetcher = async (url: string) => {
      requestedUrl = url;
      return { ok: true, status: 200 } as Response;
    };

    const result = await checkBackendHealth('http://localhost:4000/health', fetcher);

    expect(requestedUrl).toBe('http://localhost:4000/health');
    expect(result).toEqual(expect.objectContaining({ status: 'online', statusCode: 200 }));
  });

  it('marks the backend offline when /health returns an error response', async () => {
    const fetcher = async () => ({ ok: false, status: 503 } as Response);

    const result = await checkBackendHealth('http://localhost:4000/health', fetcher);

    expect(result).toEqual(expect.objectContaining({ status: 'offline', statusCode: 503 }));
  });

  it('marks the backend offline when the request cannot connect', async () => {
    const fetcher = async () => {
      throw new TypeError('Network request failed');
    };

    const result = await checkBackendHealth('http://localhost:4000/health', fetcher);

    expect(result.status).toBe('offline');
    expect(result.reason).toContain('Network request failed');
  });
});
