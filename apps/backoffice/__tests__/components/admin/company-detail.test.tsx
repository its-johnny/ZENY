import { render, screen } from '@testing-library/react';
import CompanyDetailPage from '@/app/(admin)/companies/[id]/page';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockUseQuery = jest.fn();
const mockUseMutation = jest.fn();

jest.mock('@apollo/client/react', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
  useMutation: (...args: unknown[]) => mockUseMutation(...args),
}));

jest.mock('@apollo/client', () => ({
  gql: (s: TemplateStringsArray) => s,
}));

jest.mock('@zeny/api-client', () => ({
  ADMIN_COMPANY_QUERY: 'ADMIN_COMPANY_QUERY',
  UPDATE_COMPANY_MUTATION: 'UPDATE_COMPANY_MUTATION',
  ADMIN_EVENTS_QUERY: 'ADMIN_EVENTS_QUERY',
  INVITE_MANAGER_MUTATION: 'INVITE_MANAGER_MUTATION',
  REMOVE_MANAGER_MUTATION: 'REMOVE_MANAGER_MUTATION',
  VENUES_QUERY: 'VENUES_QUERY',
  CREATE_VENUE_MUTATION: 'CREATE_VENUE_MUTATION',
  UPDATE_VENUE_MUTATION: 'UPDATE_VENUE_MUTATION',
}));

jest.mock('next/navigation', () => ({
  useParams: () => ({ id: 'co-123' }),
}));

jest.mock('next/link', () => {
  const MockLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  );
  MockLink.displayName = 'MockLink';
  return MockLink;
});

jest.mock('next/image', () => {
  const MockImage = ({ src, alt }: { src: string; alt: string }) => (
    <img src={src} alt={alt} />
  );
  MockImage.displayName = 'MockImage';
  return MockImage;
});

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, params?: Record<string, unknown>) => {
    const translations: Record<string, string> = {
      'details': 'Details',
      'contactEmail': 'Contact email',
      'website': 'Website',
      'settings': 'Settings',
      'created': 'Created',
      'lastUpdated': 'Last updated',
      'notFound': 'Company not found',
      'editCompany': 'Edit Company',
      'updateSuccess': 'Company updated successfully',
      'managersCount': `Managers (${params?.count ?? 0})`,
      'noManagers': 'No managers assigned',
      'viewUser': 'View user',
      'removeManager': 'Remove',
      'removeManagerTitle': 'Remove Manager',
      'removeManagerDescription': `Remove ${params?.username ?? ''} from ${params?.company ?? ''}?`,
      'removeSuccess': 'Manager removed successfully',
      'inviteManager': 'Invite Manager',
      'inviteEmailLabel': 'Email',
      'inviteEmailPlaceholder': 'manager@example.com',
      'inviteRoleLabel': 'Role',
      'inviteSubmit': 'Send Invitation',
      'inviteSuccess': `Invitation sent to ${params?.email ?? ''}`,
      'venues': 'Venues',
      'noVenues': 'No venues found',
      'createVenue': 'Create Venue',
      'editVenue': 'Edit Venue',
      'venueSuccess': 'Venue saved successfully',
      'events': 'Events',
      'noEvents': 'No events found',
      'recentEvents': `Recent Events (${params?.count ?? 0})`,
    };
    return translations[key] ?? key;
  },
}));

jest.mock('@/lib/stores/toast-store', () => ({
  useToastStore: (selector: (s: { addToast: () => void }) => unknown) =>
    selector({ addToast: jest.fn() }),
}));

jest.mock('@/lib/auth/token-store', () => ({
  useAuthStore: (selector: (s: { user: { id: string; globalRole: string } }) => unknown) =>
    selector({ user: { id: 'admin-1', globalRole: 'SUPERADMIN' } }),
}));

// ---------------------------------------------------------------------------
// Fixture
// ---------------------------------------------------------------------------

const baseCompany = {
  id: 'co-123',
  name: 'Acme Events',
  description: 'The best events company',
  logoUrl: null,
  contactEmail: 'contact@acme.es',
  website: 'https://acme.es',
  settings: null,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-06-01T00:00:00Z',
  managers: [
    {
      id: 'user-1',
      email: 'manager@acme.es',
      username: 'manageruser',
      avatarUrl: null,
      role: 'COMPANY_ADMIN',
    },
  ],
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('CompanyDetailPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default: company query returns data, events query returns empty
    mockUseQuery.mockImplementation((query: string) => {
      if (query === 'ADMIN_COMPANY_QUERY') {
        return { data: { company: baseCompany }, loading: false, error: null, refetch: jest.fn() };
      }
      if (query === 'ADMIN_EVENTS_QUERY') {
        return { data: { events: { edges: [], pageInfo: { hasNextPage: false, endCursor: null } } }, loading: false, error: null };
      }
      if (query === 'VENUES_QUERY') {
        return { data: { venues: { edges: [], pageInfo: { hasNextPage: false, endCursor: null } } }, loading: false, error: null, fetchMore: jest.fn(), refetch: jest.fn() };
      }
      return { data: undefined, loading: false, error: null };
    });
    mockUseMutation.mockReturnValue([jest.fn(), { loading: false }]);
  });

  it('renders loading state', () => {
    mockUseQuery.mockImplementation((query: string) => {
      if (query === 'ADMIN_COMPANY_QUERY') {
        return { data: undefined, loading: true, error: null, refetch: jest.fn() };
      }
      if (query === 'ADMIN_EVENTS_QUERY') {
        return { data: undefined, loading: false, error: null };
      }
      if (query === 'VENUES_QUERY') {
        return { data: undefined, loading: false, error: null, fetchMore: jest.fn(), refetch: jest.fn() };
      }
      return { data: undefined, loading: false, error: null };
    });
    render(<CompanyDetailPage />);
    expect(screen.getByText(/loading page content/i)).toBeInTheDocument();
  });

  it('renders error state', () => {
    mockUseQuery.mockImplementation((query: string) => {
      if (query === 'ADMIN_COMPANY_QUERY') {
        return { data: undefined, loading: false, error: { message: 'Not found' }, refetch: jest.fn() };
      }
      if (query === 'ADMIN_EVENTS_QUERY') {
        return { data: undefined, loading: false, error: null };
      }
      if (query === 'VENUES_QUERY') {
        return { data: undefined, loading: false, error: null, fetchMore: jest.fn(), refetch: jest.fn() };
      }
      return { data: undefined, loading: false, error: null };
    });
    render(<CompanyDetailPage />);
    expect(screen.getByText(/not found/i)).toBeInTheDocument();
  });

  it('renders company not found', () => {
    mockUseQuery.mockImplementation((query: string) => {
      if (query === 'ADMIN_COMPANY_QUERY') {
        return { data: { company: null }, loading: false, error: null, refetch: jest.fn() };
      }
      if (query === 'ADMIN_EVENTS_QUERY') {
        return { data: { events: { edges: [], pageInfo: { hasNextPage: false, endCursor: null } } }, loading: false, error: null };
      }
      if (query === 'VENUES_QUERY') {
        return { data: undefined, loading: false, error: null, fetchMore: jest.fn(), refetch: jest.fn() };
      }
      return { data: undefined, loading: false, error: null };
    });
    render(<CompanyDetailPage />);
    expect(screen.getByText(/company not found/i)).toBeInTheDocument();
  });

  it('renders company name and description', () => {
    render(<CompanyDetailPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Acme Events' })).toBeInTheDocument();
    expect(screen.getByText('The best events company')).toBeInTheDocument();
  });

  it('renders contact email', () => {
    render(<CompanyDetailPage />);
    expect(screen.getByText('contact@acme.es')).toBeInTheDocument();
  });

  it('renders website link', () => {
    render(<CompanyDetailPage />);
    const link = screen.getByRole('link', { name: 'https://acme.es' });
    expect(link).toHaveAttribute('href', 'https://acme.es');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('renders managers table', () => {
    render(<CompanyDetailPage />);
    expect(screen.getByText('manageruser')).toBeInTheDocument();
    expect(screen.getByText('manager@acme.es')).toBeInTheDocument();
    expect(screen.getByText('COMPANY_ADMIN')).toBeInTheDocument();
  });

  it('renders "view user" link for each manager', () => {
    render(<CompanyDetailPage />);
    const links = screen.getAllByRole('link', { name: /view user/i });
    const managerLink = links.find((l) => l.getAttribute('href') === '/users/user-1');
    expect(managerLink).toBeDefined();
  });

  it('shows "no managers" when list is empty', () => {
    mockUseQuery.mockImplementation((query: string) => {
      if (query === 'ADMIN_COMPANY_QUERY') {
        return { data: { company: { ...baseCompany, managers: [] } }, loading: false, error: null, refetch: jest.fn() };
      }
      if (query === 'ADMIN_EVENTS_QUERY') {
        return { data: { events: { edges: [], pageInfo: { hasNextPage: false, endCursor: null } } }, loading: false, error: null };
      }
      if (query === 'VENUES_QUERY') {
        return { data: { venues: { edges: [], pageInfo: { hasNextPage: false, endCursor: null } } }, loading: false, error: null, fetchMore: jest.fn(), refetch: jest.fn() };
      }
      return { data: undefined, loading: false, error: null };
    });
    render(<CompanyDetailPage />);
    expect(screen.getByText(/no managers assigned/i)).toBeInTheDocument();
  });

  it('renders breadcrumb with companies link', () => {
    render(<CompanyDetailPage />);
    expect(screen.getByRole('link', { name: /companies/i })).toHaveAttribute(
      'href',
      '/companies',
    );
  });

  it('shows managers count in section header', () => {
    render(<CompanyDetailPage />);
    expect(screen.getByText(/managers \(1\)/i)).toBeInTheDocument();
  });

  it('renders logo placeholder when no logoUrl', () => {
    render(<CompanyDetailPage />);
    expect(screen.getByText('A')).toBeInTheDocument();
  });

  it('renders venues section', () => {
    render(<CompanyDetailPage />);
    expect(screen.getByText('Venues')).toBeInTheDocument();
  });

  it('renders recent events section', () => {
    render(<CompanyDetailPage />);
    expect(screen.getByText(/recent events/i)).toBeInTheDocument();
  });

  it('shows "no events" when company has no events', () => {
    render(<CompanyDetailPage />);
    expect(screen.getByText(/no events found/i)).toBeInTheDocument();
  });

  it('renders edit button for SUPERADMIN', () => {
    render(<CompanyDetailPage />);
    expect(screen.getByRole('button', { name: /edit company/i })).toBeInTheDocument();
  });

  it('renders invite manager button for SUPERADMIN', () => {
    render(<CompanyDetailPage />);
    expect(screen.getByRole('button', { name: /invite manager/i })).toBeInTheDocument();
  });
});
