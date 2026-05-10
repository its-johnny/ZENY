import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UserDetailPage from '@/app/(admin)/users/[id]/page';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockUseQuery = jest.fn();
const mockUseMutation = jest.fn();
const mockUpdateGlobalRole = jest.fn();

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

// Default: SUPERADMIN viewer
jest.mock('@/lib/auth/token-store', () => ({
  useAuthStore: (selector: (s: { user: { globalRole: string } }) => unknown) =>
    selector({ user: { globalRole: 'SUPERADMIN' } }),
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

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('UserDetailPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseQuery.mockReturnValue({ data: { user: baseUser }, loading: false, error: null });
    mockUseMutation.mockReturnValue([mockUpdateGlobalRole, { loading: false }]);
  });

  it('renders loading state', () => {
    mockUseQuery.mockReturnValue({ data: undefined, loading: true, error: null });
    render(<UserDetailPage />);
    expect(screen.getByText(/loading user/i)).toBeInTheDocument();
  });

  it('renders error state', () => {
    mockUseQuery.mockReturnValue({
      data: undefined,
      loading: false,
      error: { message: 'Network error' },
    });
    render(<UserDetailPage />);
    expect(screen.getByText(/network error/i)).toBeInTheDocument();
  });

  it('renders user not found', () => {
    mockUseQuery.mockReturnValue({ data: { user: null }, loading: false, error: null });
    render(<UserDetailPage />);
    expect(screen.getByText(/user not found/i)).toBeInTheDocument();
  });

  it('renders user email and username', () => {
    render(<UserDetailPage />);
    // Both appear in the header and again in the Profile detail rows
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

  it('renders company roles table', () => {
    render(<UserDetailPage />);
    expect(screen.getByText('Acme Events')).toBeInTheDocument();
    expect(screen.getByText('COMPANY_ADMIN')).toBeInTheDocument();
  });

  it('shows "no company roles" when list is empty', () => {
    mockUseQuery.mockReturnValue({
      data: { user: { ...baseUser, companyRoles: [] } },
      loading: false,
      error: null,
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

  it('renders back to users link', () => {
    render(<UserDetailPage />);
    expect(screen.getByRole('link', { name: /back to users/i })).toHaveAttribute('href', '/users');
  });
});
