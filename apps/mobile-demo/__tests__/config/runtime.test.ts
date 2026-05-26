import { describe, expect, it } from '@jest/globals';
import { buildRuntimeConfig } from '../../lib/config/runtime';

describe('buildRuntimeConfig', () => {
  it('normalizes localhost GraphQL, REST, health and WebSocket URLs', () => {
    const config = buildRuntimeConfig({
      apiUrl: 'http://localhost:4000/graphql',
      wsUrl: undefined,
      demoMode: 'true',
    });

    expect(config.graphqlUrl).toBe('http://localhost:4000/graphql');
    expect(config.apiBaseUrl).toBe('http://localhost:4000');
    expect(config.healthUrl).toBe('http://localhost:4000/health');
    expect(config.wsUrl).toBe('ws://localhost:4000');
    expect(config.demoCheckoutEnabled).toBe(true);
  });

  it('disables demo checkout by default', () => {
    const config = buildRuntimeConfig({ apiUrl: 'http://localhost:4000/graphql' });
    expect(config.demoCheckoutEnabled).toBe(false);
  });

  it('supports Android emulator and LAN hosts without changing paths', () => {
    const android = buildRuntimeConfig({ apiUrl: 'http://10.0.2.2:4000', wsUrl: undefined });
    const lan = buildRuntimeConfig({ apiUrl: 'http://192.168.1.50:4000/graphql', wsUrl: undefined });

    expect(android.graphqlUrl).toBe('http://10.0.2.2:4000/graphql');
    expect(android.wsUrl).toBe('ws://10.0.2.2:4000');
    expect(lan.apiBaseUrl).toBe('http://192.168.1.50:4000');
    expect(lan.wsUrl).toBe('ws://192.168.1.50:4000');
  });
});
