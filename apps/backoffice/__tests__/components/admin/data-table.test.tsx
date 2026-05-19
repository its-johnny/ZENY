import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataTable, ColumnDef } from '@/components/admin/data-table';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      loadMore: 'Load more',
      retry: 'Retry',
      search: 'Search',
      selectAll: 'Select all',
      selectRow: 'Select row',
    };
    return map[key] ?? key;
  },
}));

jest.mock('lucide-react', () => ({
  AlertCircle: ({ className }: { className?: string }) => <span data-testid="alert-icon" className={className} />,
  RefreshCw: ({ className }: { className?: string }) => <span data-testid="refresh-icon" className={className} />,
  Search: ({ className }: { className?: string }) => <span data-testid="search-icon" className={className} />,
}));

jest.mock('@zeny/ui', () => ({
  Button: ({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string }) => (
    <button {...props}>{children}</button>
  ),
  Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => <input {...props} />,
  Card: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div data-testid="card" className={className}>{children}</div>
  ),
}));

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

interface TestItem {
  id: string;
  name: string;
  email: string;
}

const columns: ColumnDef<TestItem>[] = [
  { key: 'name', header: 'Name', render: (item) => item.name },
  { key: 'email', header: 'Email', render: (item) => item.email },
];

const items: TestItem[] = [
  { id: '1', name: 'Alice', email: 'alice@test.com' },
  { id: '2', name: 'Bob', email: 'bob@test.com' },
  { id: '3', name: 'Carol', email: 'carol@test.com' },
];

const defaultProps = {
  data: items,
  loading: false,
  columns,
  hasNextPage: false,
  onLoadMore: jest.fn(),
  emptyMessage: 'No items found',
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('DataTable', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders column headers', () => {
    render(<DataTable {...defaultProps} />);
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Email')).toBeInTheDocument();
  });

  it('renders data rows', () => {
    render(<DataTable {...defaultProps} />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('bob@test.com')).toBeInTheDocument();
    expect(screen.getByText('Carol')).toBeInTheDocument();
  });

  it('renders empty state when data is empty', () => {
    render(<DataTable {...defaultProps} data={[]} />);
    expect(screen.getByText('No items found')).toBeInTheDocument();
  });

  it('renders loading skeleton when loading with no data', () => {
    render(<DataTable {...defaultProps} data={[]} loading={true} />);
    // Skeleton rows should be present (5 rows by default)
    const table = screen.getByRole('table');
    const rows = within(table).getAllByRole('row');
    // 1 header row + 5 skeleton rows
    expect(rows.length).toBe(6);
  });

  it('renders Load More button when hasNextPage is true', () => {
    render(<DataTable {...defaultProps} hasNextPage={true} />);
    expect(screen.getByRole('button', { name: /load more/i })).toBeInTheDocument();
  });

  it('does not render Load More button when hasNextPage is false', () => {
    render(<DataTable {...defaultProps} hasNextPage={false} />);
    expect(screen.queryByRole('button', { name: /load more/i })).not.toBeInTheDocument();
  });

  it('calls onLoadMore when Load More button is clicked', async () => {
    const onLoadMore = jest.fn();
    const user = userEvent.setup();
    render(<DataTable {...defaultProps} hasNextPage={true} onLoadMore={onLoadMore} />);

    await user.click(screen.getByRole('button', { name: /load more/i }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('renders error state with retry button', () => {
    const onRetry = jest.fn();
    render(
      <DataTable
        {...defaultProps}
        data={[]}
        error={{ message: 'Something went wrong' }}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('calls onRetry when retry button is clicked', async () => {
    const onRetry = jest.fn();
    const user = userEvent.setup();
    render(
      <DataTable
        {...defaultProps}
        data={[]}
        error={{ message: 'Error' }}
        onRetry={onRetry}
      />,
    );

    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  describe('selection', () => {
    it('renders checkboxes when selectable is true', () => {
      render(
        <DataTable
          {...defaultProps}
          selectable
          selectedIds={new Set()}
          onSelectionChange={jest.fn()}
          getId={(item) => item.id}
        />,
      );
      // Select all + 3 row checkboxes
      const checkboxes = screen.getAllByRole('checkbox');
      expect(checkboxes.length).toBe(4);
    });

    it('does not render checkboxes when selectable is false', () => {
      render(<DataTable {...defaultProps} />);
      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    });

    it('calls onSelectionChange when a row checkbox is clicked', async () => {
      const onSelectionChange = jest.fn();
      const user = userEvent.setup();
      render(
        <DataTable
          {...defaultProps}
          selectable
          selectedIds={new Set()}
          onSelectionChange={onSelectionChange}
          getId={(item) => item.id}
        />,
      );

      const checkboxes = screen.getAllByRole('checkbox');
      // Click the first row checkbox (index 1, since index 0 is select all)
      await user.click(checkboxes[1]);
      expect(onSelectionChange).toHaveBeenCalledWith(new Set(['1']));
    });

    it('select all selects all visible items', async () => {
      const onSelectionChange = jest.fn();
      const user = userEvent.setup();
      render(
        <DataTable
          {...defaultProps}
          selectable
          selectedIds={new Set()}
          onSelectionChange={onSelectionChange}
          getId={(item) => item.id}
        />,
      );

      const selectAll = screen.getByRole('checkbox', { name: /select all/i });
      await user.click(selectAll);
      expect(onSelectionChange).toHaveBeenCalledWith(new Set(['1', '2', '3']));
    });

    it('select all deselects when all are already selected', async () => {
      const onSelectionChange = jest.fn();
      const user = userEvent.setup();
      render(
        <DataTable
          {...defaultProps}
          selectable
          selectedIds={new Set(['1', '2', '3'])}
          onSelectionChange={onSelectionChange}
          getId={(item) => item.id}
        />,
      );

      const selectAll = screen.getByRole('checkbox', { name: /select all/i });
      await user.click(selectAll);
      expect(onSelectionChange).toHaveBeenCalledWith(new Set());
    });
  });

  describe('search', () => {
    it('renders search input when onSearchChange is provided', () => {
      render(
        <DataTable
          {...defaultProps}
          searchValue=""
          onSearchChange={jest.fn()}
          searchPlaceholder="Search items..."
        />,
      );
      expect(screen.getByPlaceholderText('Search items...')).toBeInTheDocument();
    });

    it('does not render search input when onSearchChange is not provided', () => {
      render(<DataTable {...defaultProps} />);
      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    });

    it('calls onSearchChange when typing in search input', async () => {
      const onSearchChange = jest.fn();
      const user = userEvent.setup();
      render(
        <DataTable
          {...defaultProps}
          searchValue=""
          onSearchChange={onSearchChange}
          searchPlaceholder="Search items..."
        />,
      );

      const input = screen.getByPlaceholderText('Search items...');
      await user.type(input, 'a');
      expect(onSearchChange).toHaveBeenCalled();
    });
  });

  it('does not show Load More while loading', () => {
    render(<DataTable {...defaultProps} hasNextPage={true} loading={true} />);
    expect(screen.queryByRole('button', { name: /load more/i })).not.toBeInTheDocument();
  });

  it('renders inline loading skeleton when loading more data', () => {
    render(<DataTable {...defaultProps} loading={true} hasNextPage={true} />);
    const table = screen.getByRole('table');
    const rows = within(table).getAllByRole('row');
    // 1 header + 3 data rows + 3 skeleton rows
    expect(rows.length).toBe(7);
  });
});
