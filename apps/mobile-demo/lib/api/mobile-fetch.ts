export const MOBILE_CLIENT_ID = 'ZENY-Mobile-Demo/1.0 (React Native)';

const originalFetch = global.fetch.bind(global);

function isZenyApiRequest(url: string): boolean {
  return url.includes(':4000') || url.includes('/graphql');
}

global.fetch = ((input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.href
        : input.url;

  if (!isZenyApiRequest(url)) {
    return originalFetch(input, init);
  }

  const headers = new Headers(init?.headers);
  headers.set('X-ZENY-Client', MOBILE_CLIENT_ID);

  return originalFetch(input, { ...init, headers });
}) as typeof fetch;
