import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sidebar } from '@/components/admin/sidebar';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockLogout = jest.fn();

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      backofficeTitle: 'ZENY Backoffice',
      dashboard: 'System Health',
      users: 'Users',
      companies: 'Companies',
      events: 'Events',
      auditLogs: 'Audit Logs',
      signOut: 'Sign Out',
      mainNavigation: 'Main Navigation',
      language: 'Language',
    };
    return map[key] ?? key;
  },
  useLocale: () => 'en',
}));

jest.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ refresh: jest.fn() }),
}));

jest.mock('@/lib/auth/use-auth', () => ({
  useAuth: () => ({ logout: mockLogout }),
}));

jest.mock('@/lib/auth/token-store', () => ({
  useAuthStore: (selector: (s: { user: null }) => unknown) =>
    selector({ user: null }),
}));

jest.mock('js-cookie', () => ({
  set: jest.fn(),
}));

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Sidebar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the ZENY Backoffice title', () => {
    render(<Sidebar />);
    expect(screen.getByText('ZENY Backoffice')).toBeInTheDocument();
  });

  it('renders all navigation links', () => {
    render(<Sidebar />);
    expect(screen.getByText('System Health')).toBeInTheDocument();
    expect(screen.getByText('Users')).toBeInTheDocument();
    expect(screen.getByText('Companies')).toBeInTheDocument();
    expect(screen.getByText('Audit Logs')).toBeInTheDocument();
  });

  it('renders nav links with correct hrefs', () => {
    render(<Sidebar />);
    expect(screen.getByRole('link', { name: /system health/i })).toHaveAttribute('href', '/dashboard');
    expect(screen.getByRole('link', { name: /users/i })).toHaveAttribute('href', '/users');
    expect(screen.getByRole('link', { name: /companies/i })).toHaveAttribute('href', '/companies');
    expect(screen.getByRole('link', { name: /audit logs/i })).toHaveAttribute('href', '/audit-logs');
  });

  it('highlights the active route with aria-current', () => {
    render(<Sidebar />);
    const activeLink = screen.getByRole('link', { name: /system health/i });
    expect(activeLink).toHaveAttribute('aria-current', 'page');
    expect(activeLink).toHaveClass('bg-primary');
  });

  it('renders the sign out button', () => {
    render(<Sidebar />);
    expect(screen.getByRole('button', { name: /sign out/i })).toBeInTheDocument();
  });

  it('calls logout when sign out button is clicked', async () => {
    mockLogout.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<Sidebar />);
    await user.click(screen.getByRole('button', { name: /sign out/i }));
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
