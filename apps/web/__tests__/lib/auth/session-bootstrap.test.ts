import { describe, expect, it, beforeEach } from '@jest/globals';
import {
  beginSessionBootstrap,
  markSessionAuthenticated,
  resetSessionBootstrapState,
  waitForSessionBootstrap,
} from '../../../lib/auth/session-bootstrap';

describe('session-bootstrap', () => {
  beforeEach(() => {
    resetSessionBootstrapState();
  });

  it('deduplicates concurrent bootstrap runs', async () => {
    let runs = 0;

    const first = beginSessionBootstrap(async () => {
      runs += 1;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return 'authenticated';
    });
    const second = beginSessionBootstrap(async () => {
      runs += 1;
      return 'anonymous';
    });

    const [a, b] = await Promise.all([first, second]);

    expect(runs).toBe(1);
    expect(a).toBe('authenticated');
    expect(b).toBe('authenticated');
  });

  it('resolves immediately after markSessionAuthenticated', async () => {
    markSessionAuthenticated();
    await expect(waitForSessionBootstrap()).resolves.toBe('authenticated');
  });

  it('allows a new bootstrap after reset', async () => {
    markSessionAuthenticated();
    resetSessionBootstrapState();

    let runs = 0;
    await beginSessionBootstrap(async () => {
      runs += 1;
      return 'anonymous';
    });

    expect(runs).toBe(1);
  });
});
