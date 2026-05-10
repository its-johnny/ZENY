import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UsersPage from '@/app/(admin)/users/page';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockUseQuery = jest.fn();

jest.mock('@apollo/client/react', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

jest.mock('@apollo/client', () => ({
  gql: (s: TemplateStringsArray) => s,
}));

jest.mock('@zeny/api-client', () => ({
  ADMIN_USERS_QUERY: 'ADMIN_USERS_QUERY',
}));

jest.mock('next/link', () => {
  const MockLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  );
  MockLink.displayName = 'MockLink';
  return MockLink;
});

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const makeUser = (overrides: Partial<{
  id: string;
  email: string;
  username: string;
  globalRole: string;
  verified: boolean;
  createdAt: string;
}> = {}) => ({
  id: 'user-1',
  email: 'user@zeny.es',
  username: 'testuser',
  globalRole: 'USER',
  verified: true,
  createdAt: '2024-01-01T00:00:00Z',
  ...overrides,
});

const makeQueryResult = (users: ReturnType<typeof makeUser>[], hasNextPage = false) => ({
  data: {
    users: {
      edges: users.map((u) => ({ node: u, cursor: u.id })),
      pageInfo: { hasNextPage, endCursor: hasNextPage ? 'cursor-abc' : null },
    },
  },
  loading: false,
  error: null,
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('UsersPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders page heading', () => {
    mockUseQuery.mockReturnValue(makeQueryResult([]));
    render(<UsersPage />);
    expect(screen.getByRole('heading', { name: /users/i })).toBeInTheDocument();
  });

  it('renders loading state', () => {
    mockUseQuery.mockReturnValue({ data: undefined, loading: true, error: null });
    render(<UsersPage />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('renders error state', () => {
    mockUseQuery.mockReturnValue({
      data: undefined,
      loading: false,
      error: { message: 'Unauthorized' },
    });
    render(<UsersPage />);
    expect(screen.getByText(/unauthorized/i)).toBeInTheDocument();
  });

  it('renders empty state when no users', () => {
    mockUseQuery.mockReturnValue(makeQueryResult([]));
    render(<UsersPage />);
    expect(screen.getByText(/no users found/i)).toBeInTheDocument();
  });

  it('renders user rows', () => {
    mockUseQuery.mockReturnValue(
      makeQueryResult([
        makeUser({ id: 'u1', email: 'alice@zeny.es', username: 'alice', globalRole: 'SUPERADMIN' }),
        makeUser({ id: 'u2', email: 'bob@zeny.es', username: 'bob', globalRole: 'USER' }),
      ]),
    );
    render(<UsersPage />);
    expect(screen.getByText('alice')).toBeInTheDocument();
    expect(screen.getByText('alice@zeny.es')).toBeInTheDocument();
    expect(screen.getByText('bob')).toBeInTheDocument();
    expect(within(screen.getByRole('table')).getByText('SUPERADMIN')).toBeInTheDocument();
  });

  it('renders view links pointing to user detail pages', () => {
    mockUseQuery.mockReturnValue(
      makeQueryResult([makeUser({ id: 'user-42' })]),
    );
    render(<UsersPage />);
    const link = screen.getByRole('link', { name: /view/i });
    expect(link).toHaveAttribute('href', '/users/user-42');
  });

  it('renders search input', () => {
    mockUseQuery.mockReturnValue(makeQueryResult([]));
    render(<UsersPage />);
    expect(screen.getByRole('searchbox', { name: /search users/i })).toBeInTheDocument();
  });

  it('renders role filter dropdown', () => {
    mockUseQuery.mockReturnValue(makeQueryResult([]));
    render(<UsersPage />);
    expect(screen.getByRole('combobox', { name: /filter by role/i })).toBeInTheDocument();
  });

  it('role filter shows all role options', () => {
    mockUseQuery.mockReturnValue(makeQueryResult([]));
    render(<UsersPage />);
    const select = screen.getByRole('combobox', { name: /filter by role/i });
    expect(select).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'All roles' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'SUPERADMIN' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'SUPPORT' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'USER' })).toBeInTheDocument();
  });

  it('filters users by role client-side', async () => {
    mockUseQuery.mockReturnValue(
      makeQueryResult([
        makeUser({ id: 'u1', username: 'alice', globalRole: 'SUPERADMIN' }),
        makeUser({ id: 'u2', username: 'bob', globalRole: 'USER' }),
        makeUser({ id: 'u3', username: 'carol', globalRole: 'SUPPORT' }),
      ]),
    );
    const user = userEvent.setup();
    render(<UsersPage />);

    const select = screen.getByRole('combobox', { name: /filter by role/i });
    await user.selectOptions(select, 'SUPERADMIN');

    await waitFor(() => {
      expect(screen.getByText('alice')).toBeInTheDocument();
      expect(screen.queryByText('bob')).not.toBeInTheDocument();
      expect(screen.queryByText('carol')).not.toBeInTheDocument();
    });
  });

  it('shows all users when role filter is cleared', async () => {
    mockUseQuery.mockReturnValue(
      makeQueryResult([
        makeUser({ id: 'u1', username: 'alice', globalRole: 'SUPERADMIN' }),
        makeUser({ id: 'u2', username: 'bob', globalRole: 'USER' }),
      ]),
    );
    const user = userEvent.setup();
    render(<UsersPage />);

    const select = screen.getByRole('combobox', { name: /filter by role/i });
    await user.selectOptions(select, 'SUPERADMIN');
    await user.selectOptions(select, '');

    await waitFor(() => {
      expect(screen.getByText('alice')).toBeInTheDocument();
      expect(screen.getByText('bob')).toBeInTheDocument();
    });
  });

  it('shows load more button when hasNextPage is true', () => {
    mockUseQuery.mockReturnValue(
      makeQueryResult([makeUser()], true),
    );
    render(<UsersPage />);
    expect(screen.getByRole('button', { name: /load more/i })).toBeInTheDocument();
  });

  it('does not show load more button when no next page', () => {
    mockUseQuery.mockReturnValue(makeQueryResult([makeUser()], false));
    render(<UsersPage />);
    expect(screen.queryByRole('button', { name: /load more/i })).not.toBeInTheDocument();
  });

  it('passes search term to query', async () => {
    mockUseQuery.mockReturnValue(makeQueryResult([]));
    const user = userEvent.setup();
    render(<UsersPage />);

    const searchInput = screen.getByRole('searchbox', { name: /search users/i });
    await user.type(searchInput, 'alice');

    await waitFor(() => {
      const lastCall = mockUseQuery.mock.calls[mockUseQuery.mock.calls.length - 1];
      expect(lastCall[1]?.variables?.search).toBe('alice');
    });
  });
});
