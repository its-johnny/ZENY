import Constants from 'expo-constants';

export interface RuntimeConfigInput {
  apiUrl?: string;
  wsUrl?: string;
  demoMode?: string | boolean;
  scannerCacheMasterKey?: string;
}

export interface RuntimeConfig {
  graphqlUrl: string;
  apiBaseUrl: string;
  healthUrl: string;
  wsUrl: string;
  /** When true, purchases confirm via the `confirmDemoOrder` GraphQL mutation (no Stripe). */
  demoCheckoutEnabled: boolean;
  scannerCacheMasterKey: string;
}

const DEFAULT_GRAPHQL_URL = 'http://localhost:4000/graphql';
const DEFAULT_SCANNER_KEY = 'zeny-dev-cache-master-key-only-not-for-prod';

function normalizeGraphqlUrl(rawUrl?: string): string {
  if (!rawUrl?.trim()) return DEFAULT_GRAPHQL_URL;
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/graphql') ? trimmed : `${trimmed}/graphql`;
}

function toApiBaseUrl(graphqlUrl: string): string {
  return graphqlUrl.replace(/\/graphql$/, '');
}

function deriveWsUrl(apiBaseUrl: string): string {
  return apiBaseUrl.replace(/^https:\/\//, 'wss://').replace(/^http:\/\//, 'ws://');
}

function parseBoolean(value: string | boolean | undefined, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

export function buildRuntimeConfig(input: RuntimeConfigInput = {}): RuntimeConfig {
  const graphqlUrl = normalizeGraphqlUrl(input.apiUrl);
  const apiBaseUrl = toApiBaseUrl(graphqlUrl);
  const wsUrl = input.wsUrl?.replace(/\/+$/, '') || deriveWsUrl(apiBaseUrl);

  return {
    graphqlUrl,
    apiBaseUrl,
    healthUrl: `${apiBaseUrl}/health`,
    wsUrl,
    demoCheckoutEnabled: parseBoolean(input.demoMode, false),
    scannerCacheMasterKey: input.scannerCacheMasterKey || DEFAULT_SCANNER_KEY,
  };
}

export const runtimeConfig = buildRuntimeConfig({
  apiUrl:
    process.env.EXPO_PUBLIC_API_URL ??
    (Constants.expoConfig?.extra?.apiUrl as string | undefined),
  wsUrl:
    process.env.EXPO_PUBLIC_WS_URL ??
    (Constants.expoConfig?.extra?.wsUrl as string | undefined),
  demoMode:
    process.env.EXPO_PUBLIC_DEMO_MODE ??
    (Constants.expoConfig?.extra?.demoMode as boolean | undefined),
  scannerCacheMasterKey:
    process.env.EXPO_PUBLIC_SCANNER_CACHE_MASTER_KEY ??
    (Constants.expoConfig?.extra?.scannerCacheMasterKey as string | undefined),
});
