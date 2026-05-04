import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuditLogsPage from '@/app/(admin)/audit-logs/page';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockUseQuery = jest.fn();

jest.mock('@apollo/client', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
  gql: (s: TemplateStringsArray) => s,
}));

jest.mock('@zeny/api-client', () => ({
  AUDIT_LOGS_QUERY: 'AUDIT_LOGS_QUERY',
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

const logWithMetadata = {
  id: 'log-1',
  action: 'global_role_changed',
  resourceType: 'user',
  resourceId: 'user-123',
  metadata: { from: 'USER', to: 'SUPPORT' },
  createdAt: '2024-06-01T10:00:00Z',
  user: { id: 'actor-1', email: 'admin@zeny.es', username: 'adminuser' },
};

const logWithoutMetadata = {
  id: 'log-2',
  action: 'user_logged_in',
  resourceType: 'user',
  resourceId: 'user-456',
  metadata: null,
  createdAt: '2024-06-01T09:00:00Z',
  user: { id: 'user-456', email: 'user@zeny.es', username: 'regularuser' },
};

const systemLog = {
  id: 'log-3',
  action: 'CREATE',
  resourceType: 'COMPANY',
  resourceId: 'co-1',
  metadata: null,
  createdAt: '2024-06-01T08:00:00Z',
  user: null,
};

type LogFixture = typeof logWithMetadata;

function makeData(logs: LogFixture[]) {
  return {
    auditLogs: {
      edges: logs.map((l) => ({ node: l, cursor: l.id })),
      pageInfo: { hasNextPage: false, endCursor: null },
    },
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('AuditLogsPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseQuery.mockReturnValue({
      data: makeData([logWithMetadata, logWithoutMetadata, systemLog]),
      loading: false,
      error: null,
    });
  });

  it('renders the page heading', () => {
    render(<AuditLogsPage />);
    expect(screen.getByRole('heading', { name: /audit logs/i })).toBeInTheDocument();
  });

  it('renders filter inputs', () => {
    render(<AuditLogsPage />);
    expect(screen.getByLabelText(/user id/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/resource type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^action$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^from$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^to$/i)).toBeInTheDocument();
  });

  it('renders loading state', () => {
    mockUseQuery.mockReturnValue({ data: undefined, loading: true, error: null });
    render(<AuditLogsPage />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('renders error state', () => {
    mockUseQuery.mockReturnValue({
      data: undefined,
      loading: false,
      error: { message: 'Unauthorized' },
    });
    render(<AuditLogsPage />);
    expect(screen.getByText(/unauthorized/i)).toBeInTheDocument();
  });

  it('renders empty state', () => {
    mockUseQuery.mockReturnValue({
      data: makeData([]),
      loading: false,
      error: null,
    });
    render(<AuditLogsPage />);
    expect(screen.getByText(/no audit logs found/i)).toBeInTheDocument();
  });

  it('renders log rows with action badges', () => {
    render(<AuditLogsPage />);
    expect(screen.getByText('global_role_changed')).toBeInTheDocument();
    expect(screen.getByText('user_logged_in')).toBeInTheDocument();
  });

  it('renders user link for logs with a user', () => {
    render(<AuditLogsPage />);
    const link = screen.getByRole('link', { name: 'adminuser' });
    expect(link).toHaveAttribute('href', '/users/actor-1');
  });

  it('renders "System" for logs without a user', () => {
    render(<AuditLogsPage />);
    expect(screen.getByText('System')).toBeInTheDocument();
  });

  it('shows "Show" button for logs with metadata', () => {
    render(<AuditLogsPage />);
    expect(screen.getByRole('button', { name: /show/i })).toBeInTheDocument();
  });

  it('expands metadata row on Show click', async () => {
    const user = userEvent.setup();
    render(<AuditLogsPage />);

    await user.click(screen.getByRole('button', { name: /show/i }));

    await waitFor(() => {
      expect(screen.getByText(/"from": "USER"/)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /hide/i })).toBeInTheDocument();
  });

  it('collapses metadata row on Hide click', async () => {
    const user = userEvent.setup();
    render(<AuditLogsPage />);

    await user.click(screen.getByRole('button', { name: /show/i }));
    await user.click(screen.getByRole('button', { name: /hide/i }));

    await waitFor(() => {
      expect(screen.queryByText(/"from": "USER"/)).not.toBeInTheDocument();
    });
  });

  it('resets filters on Reset Filters click', async () => {
    const user = userEvent.setup();
    render(<AuditLogsPage />);

    const userIdInput = screen.getByLabelText(/user id/i);
    await user.type(userIdInput, 'some-id');
    expect(userIdInput).toHaveValue('some-id');

    await user.click(screen.getByRole('button', { name: /reset filters/i }));
    expect(userIdInput).toHaveValue('');
  });

  it('shows Load more button when hasNextPage is true', () => {
    mockUseQuery.mockReturnValue({
      data: {
        auditLogs: {
          edges: [{ node: logWithMetadata, cursor: 'c1' }],
          pageInfo: { hasNextPage: true, endCursor: 'cursor-abc' },
        },
      },
      loading: false,
      error: null,
    });
    render(<AuditLogsPage />);
    expect(screen.getByRole('button', { name: /load more/i })).toBeInTheDocument();
  });
});
