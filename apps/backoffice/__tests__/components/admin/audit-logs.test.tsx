import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuditLogsPage from '@/app/(admin)/audit-logs/page';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockUseQuery = jest.fn();
const mockRefetch = jest.fn();

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, params?: Record<string, unknown>) => {
    const map: Record<string, string> = {
      title: 'Audit Logs',
      subtitle: 'Immutable record of all administrative and user actions',
      filters: 'Filters',
      userId: 'User ID',
      userIdPlaceholder: 'Filter by user ID...',
      action: 'Action',
      from: 'From',
      to: 'To',
      allActions: 'All actions',
      invalidDateRange: 'Start date cannot be after end date',
      'columns.timestamp': 'Timestamp',
      'columns.user': 'User',
      'columns.action': 'Action',
      'columns.resource': 'Resource',
      'columns.resourceId': 'Resource ID',
      'columns.details': 'Details',
      'columns.metadata': 'Metadata',
      system: 'System',
      show: 'Show',
      hide: 'Hide',
      noLogsFound: 'No audit logs found',
      totalEntries: `${Number(params?.count ?? 0)} entries`,
      expandEntry: 'Expand entry',
      collapseEntry: 'Collapse entry',
      // common keys
      resetFilters: 'Reset Filters',
      loading: 'Loading...',
      retry: 'Retry',
      page: 'Page',
      of: 'of',
      previous: 'Previous',
      next: 'Next',
    };
    return map[key] ?? key;
  },
}));

jest.mock('lucide-react', () => ({
  ChevronDown: () => <span data-testid="chevron-down" />,
  ChevronRight: () => <span data-testid="chevron-right" />,
}));

jest.mock('@apollo/client/react', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

jest.mock('@apollo/client', () => ({
  gql: (s: TemplateStringsArray) => s,
}));

jest.mock('@zeny/api-client', () => ({
  AUDIT_LOGS_QUERY: 'AUDIT_LOGS_QUERY',
}));

jest.mock('next/link', () => {
  const MockLink = ({ href, children, onClick }: { href: string; children: React.ReactNode; onClick?: (e: React.MouseEvent) => void }) => (
    <a href={href} onClick={onClick}>{children}</a>
  );
  MockLink.displayName = 'MockLink';
  return MockLink;
});

jest.mock('@/components/admin/error-display', () => ({
  ErrorDisplay: ({ error, onRetry }: { error: { message: string }; onRetry?: () => void }) => (
    <div data-testid="error-display">
      <p>{error.message}</p>
      {onRetry && <button onClick={onRetry}>Retry</button>}
    </div>
  ),
}));

jest.mock('@/components/admin/table-skeleton', () => ({
  TableSkeleton: () => <div data-testid="table-skeleton">Loading...</div>,
}));

jest.mock('@zeny/ui', () => ({
  Button: ({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string }) => {
    const { ...rest } = props;
    // Remove non-DOM props
    const domProps = Object.fromEntries(
      Object.entries(rest).filter(([k]) => !['variant', 'size'].includes(k))
    );
    return <button {...domProps}>{children}</button>;
  },
  Card: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
}));

jest.mock('@/lib/validation/schemas', () => ({
  auditLogFilterSchema: {
    safeParse: (data: { from?: string; to?: string }) => {
      if (data.from && data.to && new Date(data.from) > new Date(data.to)) {
        return { success: false, error: { issues: [{ message: 'Start date cannot be after end date' }] } };
      }
      return { success: true, data };
    },
  },
}));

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

type LogFixture = typeof logWithMetadata | typeof logWithoutMetadata | typeof systemLog;

function makeData(logs: LogFixture[], total?: number) {
  return {
    auditLogs: {
      entries: logs,
      total: total ?? logs.length,
      hasNextPage: (total ?? logs.length) > 50,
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
      refetch: mockRefetch,
    });
  });

  it('renders the page heading', () => {
    render(<AuditLogsPage />);
    expect(screen.getByRole('heading', { name: /audit logs/i })).toBeInTheDocument();
  });

  it('renders filter inputs (user, action, date range)', () => {
    render(<AuditLogsPage />);
    expect(screen.getByLabelText(/user id/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^action$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^from$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^to$/i)).toBeInTheDocument();
  });

  it('renders loading state with skeleton', () => {
    mockUseQuery.mockReturnValue({ data: undefined, loading: true, error: null, refetch: mockRefetch });
    render(<AuditLogsPage />);
    expect(screen.getByTestId('table-skeleton')).toBeInTheDocument();
  });

  it('renders error state with retry', () => {
    mockUseQuery.mockReturnValue({
      data: undefined,
      loading: false,
      error: { message: 'Unauthorized' },
      refetch: mockRefetch,
    });
    render(<AuditLogsPage />);
    expect(screen.getByTestId('error-display')).toBeInTheDocument();
    expect(screen.getByText(/unauthorized/i)).toBeInTheDocument();
  });

  it('calls refetch when retry is clicked on error', async () => {
    const user = userEvent.setup();
    mockUseQuery.mockReturnValue({
      data: undefined,
      loading: false,
      error: { message: 'Server error' },
      refetch: mockRefetch,
    });
    render(<AuditLogsPage />);
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(mockRefetch).toHaveBeenCalled();
  });

  it('renders empty state when no entries match', () => {
    mockUseQuery.mockReturnValue({
      data: makeData([]),
      loading: false,
      error: null,
      refetch: mockRefetch,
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

  it('displays metadata field count for logs with metadata', () => {
    render(<AuditLogsPage />);
    expect(screen.getByText('2 fields')).toBeInTheDocument();
  });

  it('expands metadata row on expand button click showing formatted JSON', async () => {
    const user = userEvent.setup();
    render(<AuditLogsPage />);

    const expandButtons = screen.getAllByRole('button', { name: /expand entry/i });
    await user.click(expandButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/"from": "USER"/)).toBeInTheDocument();
    });
  });

  it('collapses metadata row on second click', async () => {
    const user = userEvent.setup();
    render(<AuditLogsPage />);

    const expandButtons = screen.getAllByRole('button', { name: /expand entry/i });
    await user.click(expandButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/"from": "USER"/)).toBeInTheDocument();
    });

    const collapseButton = screen.getByRole('button', { name: /collapse entry/i });
    await user.click(collapseButton);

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

  it('displays total count', () => {
    render(<AuditLogsPage />);
    expect(screen.getByText(/3 entries/i)).toBeInTheDocument();
  });

  it('shows pagination controls when total exceeds page size', () => {
    mockUseQuery.mockReturnValue({
      data: makeData([logWithMetadata], 100),
      loading: false,
      error: null,
      refetch: mockRefetch,
    });
    render(<AuditLogsPage />);
    expect(screen.getByRole('button', { name: /previous/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument();
  });

  it('disables Previous button on first page', () => {
    mockUseQuery.mockReturnValue({
      data: makeData([logWithMetadata], 100),
      loading: false,
      error: null,
      refetch: mockRefetch,
    });
    render(<AuditLogsPage />);
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
  });

  it('does not show pagination when total fits in one page', () => {
    render(<AuditLogsPage />);
    expect(screen.queryByRole('button', { name: /previous/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /next/i })).not.toBeInTheDocument();
  });

  it('passes page size 50 to the query', () => {
    render(<AuditLogsPage />);
    expect(mockUseQuery).toHaveBeenCalledWith(
      'AUDIT_LOGS_QUERY',
      expect.objectContaining({
        variables: expect.objectContaining({ limit: 50, offset: 0 }),
      }),
    );
  });

  it('filters by action type when selected', async () => {
    const user = userEvent.setup();
    render(<AuditLogsPage />);

    const actionSelect = screen.getByLabelText(/^action$/i);
    await user.selectOptions(actionSelect, 'user_created');

    expect(mockUseQuery).toHaveBeenLastCalledWith(
      'AUDIT_LOGS_QUERY',
      expect.objectContaining({
        variables: expect.objectContaining({ action: 'user_created' }),
      }),
    );
  });
});
