import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UserDetailPage from '@/app/(admin)/users/[id]/page';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockUseQuery = jest.fn();
const mockUseMutation = jest.fn();
const mockUpdateGlobalRole = jest.fn();
const mockAddToast = jest.fn();

jest.mock('@apollo/client/react', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
  useMutation: (...args: unknown[]) => mockUseMutation(...args),
}));

jest.mock('@apollo/client', () => ({
  gql: (s: TemplateStringsArray) => s,
}));

jest.mock('@zeny/api-client', () => ({
  ADMIN_USER_QUERY: 'ADMIN_USER_QUERY',
  UPDATE_GLOBAL_ROLE_MUTATION: 'UPDATE_GLOBAL_ROLE_MUTATION',
  USER_AUDIT_LOGS_QUERY: 'USER_AUDIT_LOGS_QUERY',
}));

jest.mock('next/navigation', () => ({
  useParams: () => ({ id: 'user-123' }),
}));

jest.mock('next/link', () => {
  const MockLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  );
  MockLink.displayName = 'MockLink';
  return MockLink;
});

// Default: SUPERADMIN viewer with different ID than the viewed user
const mockAuthUser = { id: 'admin-999', globalRole: 'SUPERADMIN' };

jest.mock('@/lib/auth/token-store', () => ({
  useAuthStore: (selector: (s: { user: { id: string; globalRole: string } }) => unknown) =>
    selector({ user: mockAuthUser }),
}));

jest.mock('@/lib/stores/toast-store', () => ({
  useToastStore: (selector: (s: { addToast: typeof mockAddToast }) => unknown) =>
    selector({ addToast: mockAddToast }),
}));

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, string>) => {
    const translations: Record<string, string> = {
      profile: 'Profile',
      phone: 'Phone',
      phoneVerified: 'Phone verified',
      emailVerified: 'Email verified',
      language: 'Language',
      theme: 'Theme',
      notificationPreferences: 'Notification Preferences',
      joined: 'Joined',
      lastUpdated: 'Last updated',
      notFound: 'User not found',
      globalRole: 'Global Role',
      changeRole: 'Change global role',
      roleChangeAuditNote: "Change this user's platform-wide role. This action is audit-logged.",
      selfRoleDisabled: 'You cannot change your own role',
      companyRoles: 'Company Roles',
      noCompanyRoles: 'No company roles assigned',
      company: 'Company',
      role: 'Role',
      since: 'Since',
      recentAuditLogs: 'Recent Audit Logs',
      noAuditLogs: 'No audit log entries for this user',
      saving: 'Saving…',
      backToUsers: 'Back to Users',
    };
    if (key === 'roleChangeSuccess' && values?.role) {
      return `Role updated to ${values.role}`;
    }
    if (key === 'supportReadOnly' && values?.role) {
      return `Current role: ${values.role}. Role changes require SUPERADMIN access.`;
    }
    return translations[key] ?? key;
  },
}));

jest.mock('@/components/admin/detail-view', () => ({
  DetailView: ({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) => (
    <div data-testid="detail-view">
      <h1>{title}</h1>
      {actions && <div data-testid="detail-view-actions">{actions}</div>}
      {children}
    </div>
  ),
}));

jest.mock('@/components/admin/page-skeleton', () => ({
  PageSkeleton: () => <div data-testid="page-skeleton">Loading...</div>,
}));

jest.mock('@/components/admin/error-display', () => ({
  ErrorDisplay: ({ error, onRetry }: { error: { message: string }; onRetry?: () => void }) => (
    <div data-testid="error-display">
      <p>{error.message}</p>
      {onRetry && <button onClick={onRetry}>Retry</button>}
    </div>
  ),
}));

// ---------------------------------------------------------------------------
// Fixture
// ---------------------------------------------------------------------------

const baseUser = {
  id: 'user-123',
  email: 'admin@zeny.es',
  username: 'adminuser',
  phone: '+34600000000',
  phoneVerified: true,
  avatarUrl: null,
  globalRole: 'SUPPORT',
  language: 'ES',
  theme: 'dark',
  verified: true,
  notificationPreferences: { email: true, push: false, sms: true },
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-06-01T00:00:00Z',
  companyRoles: [
    {
      role: 'COMPANY_ADMIN',
      createdAt: '2024-02-01T00:00:00Z',
      company: { id: 'co-1', name: 'Acme Events' },
    },
  ],
};

const baseAuditLogs = {
  auditLogs: {
    entries: [
      {
        id: 'log-1',
        action: 'role_changed',
        resourceType: 'User',
        resourceId: 'user-123',
        metadata: null,
        createdAt: '2024-05-01T10:00:00Z',
      },
    ],
    total: 1,
  },
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('UserDetailPage', () => {
  const mockRefetch = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthUser.id = 'admin-999';
    mockAuthUser.globalRole = 'SUPERADMIN';
    // useQuery is called twice: first for user data, second for audit logs
    mockUseQuery.mockImplementation((...args: unknown[]) => {
      const query = args[0];
      if (query === 'USER_AUDIT_LOGS_QUERY') {
        return { data: baseAuditLogs, loading: false };
      }
      return { data: { user: baseUser }, loading: false, error: null, refetch: mockRefetch };
    });
    mockUseMutation.mockReturnValue([mockUpdateGlobalRole, { loading: false }]);
  });

  it('renders loading state', () => {
    mockUseQuery.mockImplementation((...args: unknown[]) => {
      const query = args[0];
      if (query === 'USER_AUDIT_LOGS_QUERY') {
        return { data: undefined, loading: true };
      }
      return { data: undefined, loading: true, error: null, refetch: mockRefetch };
    });
    render(<UserDetailPage />);
    expect(screen.getByTestId('page-skeleton')).toBeInTheDocument();
  });

  it('renders error state', () => {
    mockUseQuery.mockImplementation((...args: unknown[]) => {
      const query = args[0];
      if (query === 'USER_AUDIT_LOGS_QUERY') {
        return { data: undefined, loading: false };
      }
      return {
        data: undefined,
        loading: false,
        error: { message: 'Network error' },
        refetch: mockRefetch,
      };
    });
    render(<UserDetailPage />);
    expect(screen.getByText(/network error/i)).toBeInTheDocument();
  });

  it('renders user not found', () => {
    mockUseQuery.mockImplementation((...args: unknown[]) => {
      const query = args[0];
      if (query === 'USER_AUDIT_LOGS_QUERY') {
        return { data: undefined, loading: false };
      }
      return { data: { user: null }, loading: false, error: null, refetch: mockRefetch };
    });
    render(<UserDetailPage />);
    expect(screen.getByText(/user not found/i)).toBeInTheDocument();
  });

  it('renders user email and username', () => {
    render(<UserDetailPage />);
    expect(screen.getAllByText('admin@zeny.es').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('adminuser').length).toBeGreaterThanOrEqual(1);
  });

  it('renders the role badge', () => {
    render(<UserDetailPage />);
    expect(screen.getByLabelText(/role: support/i)).toBeInTheDocument();
  });

  it('renders profile detail rows', () => {
    render(<UserDetailPage />);
    expect(screen.getByText('Phone')).toBeInTheDocument();
    expect(screen.getByText('+34600000000')).toBeInTheDocument();
    expect(screen.getByText('Language')).toBeInTheDocument();
    expect(screen.getByText('ES')).toBeInTheDocument();
  });

  it('renders notification preferences', () => {
    render(<UserDetailPage />);
    expect(screen.getByText('Notification Preferences')).toBeInTheDocument();
    // Email is enabled, Push is disabled, SMS is enabled
    const enabledItems = screen.getAllByText('Enabled');
    const disabledItems = screen.getAllByText('Disabled');
    expect(enabledItems.length).toBe(2);
    expect(disabledItems.length).toBe(1);
  });

  it('renders company roles table', () => {
    render(<UserDetailPage />);
    expect(screen.getByText('Acme Events')).toBeInTheDocument();
    expect(screen.getByText('COMPANY_ADMIN')).toBeInTheDocument();
  });

  it('shows "no company roles" when list is empty', () => {
    mockUseQuery.mockImplementation((...args: unknown[]) => {
      const query = args[0];
      if (query === 'USER_AUDIT_LOGS_QUERY') {
        return { data: baseAuditLogs, loading: false };
      }
      return {
        data: { user: { ...baseUser, companyRoles: [] } },
        loading: false,
        error: null,
        refetch: mockRefetch,
      };
    });
    render(<UserDetailPage />);
    expect(screen.getByText(/no company roles assigned/i)).toBeInTheDocument();
  });

  it('renders role selector for SUPERADMIN viewer', () => {
    render(<UserDetailPage />);
    expect(screen.getByRole('combobox', { name: /change global role/i })).toBeInTheDocument();
  });

  it('calls updateGlobalRole mutation on role change', async () => {
    mockUpdateGlobalRole.mockResolvedValue({});
    const user = userEvent.setup();
    render(<UserDetailPage />);

    const select = screen.getByRole('combobox', { name: /change global role/i });
    await user.selectOptions(select, 'SUPERADMIN');

    await waitFor(() => {
      expect(mockUpdateGlobalRole).toHaveBeenCalledWith({
        variables: { userId: 'user-123', role: 'SUPERADMIN' },
      });
    });
  });

  it('disables role selector for self-modification', () => {
    // Set current user ID to match viewed user
    mockAuthUser.id = 'user-123';
    mockAuthUser.globalRole = 'SUPERADMIN';

    render(<UserDetailPage />);
    const select = screen.getByRole('combobox', { name: /change global role/i });
    expect(select).toBeDisabled();
    expect(screen.getByText(/you cannot change your own role/i)).toBeInTheDocument();

    // Reset auth user
    mockAuthUser.id = 'admin-999';
  });

  it('renders recent audit logs', () => {
    render(<UserDetailPage />);
    expect(screen.getByText('Recent Audit Logs')).toBeInTheDocument();
    expect(screen.getByText('role_changed')).toBeInTheDocument();
  });

  it('shows empty audit logs message when no entries', () => {
    mockUseQuery.mockImplementation((...args: unknown[]) => {
      const query = args[0];
      if (query === 'USER_AUDIT_LOGS_QUERY') {
        return { data: { auditLogs: { entries: [], total: 0 } }, loading: false };
      }
      return { data: { user: baseUser }, loading: false, error: null, refetch: mockRefetch };
    });
    render(<UserDetailPage />);
    expect(screen.getByText(/no audit log entries for this user/i)).toBeInTheDocument();
  });

  it('renders back to users link when user not found', () => {
    mockUseQuery.mockImplementation((...args: unknown[]) => {
      const query = args[0];
      if (query === 'USER_AUDIT_LOGS_QUERY') {
        return { data: undefined, loading: false };
      }
      return { data: { user: null }, loading: false, error: null, refetch: mockRefetch };
    });
    render(<UserDetailPage />);
    expect(screen.getByRole('link', { name: /back to users/i })).toHaveAttribute('href', '/users');
  });
});
