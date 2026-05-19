/**
 * Tests for the silent refresh retry logic.
 * Validates: Requirement 18.7 — retry up to 3 times with 1s intervals
 */

import { refreshWithRetry } from '@/lib/auth/refresh-with-retry';

describe('refreshWithRetry', () => {
  const mockUser = {
    id: '1',
    email: 'admin@test.com',
    username: 'admin',
    globalRole: 'SUPERADMIN',
  };

  const successResponse = {
    ok: true,
    json: () => Promise.resolve({ accessToken: 'new-token', user: mockUser }),
  };

  const failResponse = {
    ok: false,
    json: () => Promise.resolve({ error: 'Refresh failed' }),
  };

  beforeEach(() => {
    (global.fetch as jest.Mock) = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns data on first successful attempt', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(successResponse);

    const result = await refreshWithRetry(3, 10);

    expect(result).toEqual({ accessToken: 'new-token', user: mockUser });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('retries on failure and succeeds on second attempt', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(failResponse)
      .mockResolvedValueOnce(successResponse);

    const result = await refreshWithRetry(3, 10);

    expect(result).toEqual({ accessToken: 'new-token', user: mockUser });
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('retries on failure and succeeds on third attempt', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(failResponse)
      .mockResolvedValueOnce(failResponse)
      .mockResolvedValueOnce(successResponse);

    const result = await refreshWithRetry(3, 10);

    expect(result).toEqual({ accessToken: 'new-token', user: mockUser });
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });

  it('throws after all 3 retries are exhausted', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(failResponse)
      .mockResolvedValueOnce(failResponse)
      .mockResolvedValueOnce(failResponse);

    await expect(refreshWithRetry(3, 10)).rejects.toThrow('Refresh failed');
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });

  it('handles network errors (fetch throws) with retries', async () => {
    (global.fetch as jest.Mock)
      .mockRejectedValueOnce(new Error('Network error'))
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(successResponse);

    const result = await refreshWithRetry(3, 10);

    expect(result).toEqual({ accessToken: 'new-token', user: mockUser });
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });

  it('throws the last error after all retries fail with network errors', async () => {
    (global.fetch as jest.Mock)
      .mockRejectedValueOnce(new Error('Network error 1'))
      .mockRejectedValueOnce(new Error('Network error 2'))
      .mockRejectedValueOnce(new Error('Network error 3'));

    await expect(refreshWithRetry(3, 10)).rejects.toThrow('Network error 3');
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });

  it('calls /api/auth/refresh with POST method', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(successResponse);

    await refreshWithRetry(3, 10);

    expect(global.fetch).toHaveBeenCalledWith('/api/auth/refresh', { method: 'POST' });
  });

  it('respects the maxRetries parameter', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(failResponse)
      .mockResolvedValueOnce(failResponse);

    await expect(refreshWithRetry(2, 10)).rejects.toThrow('Refresh failed');
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});
