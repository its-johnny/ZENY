import { proxy } from '../proxy';
import { REFRESH_TOKEN_COOKIE } from '@/lib/auth/cookies';

// Mock NextResponse
const mockRedirect = jest.fn((url) => ({
  type: 'redirect',
  url: url.toString(),
  cookies: {
    set: jest.fn(),
  },
}));

const mockNext = jest.fn(() => ({
  type: 'next',
  cookies: {
    set: jest.fn(),
  },
}));

jest.mock('next/server', () => {
  return {
    NextResponse: {
      redirect: (url: any) => mockRedirect(url),
      next: () => mockNext(),
    },
  };
});

function createMockRequest(
  pathname: string,
  cookies: Record<string, string> = {},
  headers: Record<string, string> = {}
) {
  return {
    nextUrl: {
      pathname,
    },
    url: `http://localhost${pathname}`,
    cookies: {
      get: (name: string) => {
        const val = cookies[name];
        return val !== undefined ? { value: val } : undefined;
      },
      has: (name: string) => cookies[name] !== undefined,
    },
    headers: {
      get: (name: string) => headers[name.toLowerCase()] ?? null,
    },
  } as any;
}

describe('Proxy Middleware (apps/web/proxy.ts)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Authentication Protection', () => {
    it('redirects unauthenticated requests targeting /backoffice/dashboard to /login', () => {
      const request = createMockRequest('/backoffice/dashboard');
      
      const response = proxy(request);

      expect(mockRedirect).toHaveBeenCalledTimes(1);
      expect(mockRedirect).toHaveBeenCalledWith(
        expect.objectContaining({
          pathname: '/login',
          searchParams: expect.any(URLSearchParams),
        })
      );
      
      // Check that the redirect URL has correct next param
      const redirectUrl = mockRedirect.mock.calls[0][0] as URL;
      expect(redirectUrl.searchParams.get('next')).toBe('/backoffice/dashboard');
    });

    it('allows authenticated requests targeting /backoffice/dashboard to proceed when token is present', () => {
      const request = createMockRequest('/backoffice/dashboard', {
        [REFRESH_TOKEN_COOKIE]: 'valid-refresh-token',
      });

      const response = proxy(request);

      // Should not redirect
      expect(mockRedirect).not.toHaveBeenCalled();
      // Should return a next response or proceed
      expect(response).toBeDefined();
    });

    it('redirects requests targeting /backoffice/dashboard if refresh token is present but blank', () => {
      const request = createMockRequest('/backoffice/dashboard', {
        [REFRESH_TOKEN_COOKIE]: '  ',
      });

      const response = proxy(request);

      expect(mockRedirect).toHaveBeenCalledTimes(1);
      const redirectUrl = mockRedirect.mock.calls[0][0] as URL;
      expect(redirectUrl.searchParams.get('next')).toBe('/backoffice/dashboard');
    });

    it('allows public routes like /events or home to proceed without redirection', () => {
      const homeRequest = createMockRequest('/');
      const eventsRequest = createMockRequest('/events');

      proxy(homeRequest);
      proxy(eventsRequest);

      expect(mockRedirect).not.toHaveBeenCalled();
    });

    it('allows other protected routes like /dashboard when token is present, and redirects when missing', () => {
      const dashboardReqUnauth = createMockRequest('/dashboard');
      proxy(dashboardReqUnauth);
      expect(mockRedirect).toHaveBeenCalledTimes(1);

      jest.clearAllMocks();

      const dashboardReqAuth = createMockRequest('/dashboard', {
        [REFRESH_TOKEN_COOKIE]: 'token',
      });
      proxy(dashboardReqAuth);
      expect(mockRedirect).not.toHaveBeenCalled();
    });
  });

  describe('Static Assets and API Exclusion Check', () => {
    it('does not protect api routes if they are passed to the proxy', () => {
      const request = createMockRequest('/api/users');
      proxy(request);
      expect(mockRedirect).not.toHaveBeenCalled();
    });

    it('does not protect static assets if they are passed to the proxy', () => {
      const staticReq = createMockRequest('/_next/static/chunks/main.js');
      const imageReq = createMockRequest('/_next/image?url=logo.png');
      const faviconReq = createMockRequest('/favicon.ico');

      proxy(staticReq);
      proxy(imageReq);
      proxy(faviconReq);

      expect(mockRedirect).not.toHaveBeenCalled();
    });
  });

  describe('Locale Detection', () => {
    it('sets NEXT_LOCALE cookie if it is missing or unsupported', () => {
      const request = createMockRequest('/', {}, { 'accept-language': 'en-US,en;q=0.9' });
      
      const response = proxy(request);

      expect(response).toBeDefined();
      // Should set NEXT_LOCALE cookie to en
      expect(response.cookies.set).toHaveBeenCalledWith(
        'NEXT_LOCALE',
        'en',
        expect.objectContaining({ path: '/' })
      );
    });

    it('does not overwrite NEXT_LOCALE if valid locale cookie already exists', () => {
      const request = createMockRequest('/', { NEXT_LOCALE: 'es' });
      
      const response = proxy(request);

      // If cookie exists and is valid, we shouldn't attempt to re-set it
      if (response) {
        expect(response.cookies.set).not.toHaveBeenCalledWith('NEXT_LOCALE', expect.any(String), expect.any(Object));
      }
    });
  });
});
