import { render, screen } from '@testing-library/react';
import CompanyDetailPage from '@/app/(admin)/companies/[id]/page';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockUseQuery = jest.fn();

jest.mock('@apollo/client', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
  gql: (s: TemplateStringsArray) => s,
}));

jest.mock('@zeny/api-client', () => ({
  ADMIN_COMPANY_QUERY: 'ADMIN_COMPANY_QUERY',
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
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  );
  MockImage.displayName = 'MockImage';
  return MockImage;
});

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
    mockUseQuery.mockReturnValue({ data: { company: baseCompany }, loading: false, error: null });
  });

  it('renders loading state', () => {
    mockUseQuery.mockReturnValue({ data: undefined, loading: true, error: null });
    render(<CompanyDetailPage />);
    expect(screen.getByText(/loading company/i)).toBeInTheDocument();
  });

  it('renders error state', () => {
    mockUseQuery.mockReturnValue({
      data: undefined,
      loading: false,
      error: { message: 'Not found' },
    });
    render(<CompanyDetailPage />);
    expect(screen.getByText(/not found/i)).toBeInTheDocument();
  });

  it('renders company not found', () => {
    mockUseQuery.mockReturnValue({ data: { company: null }, loading: false, error: null });
    render(<CompanyDetailPage />);
    expect(screen.getByText(/company not found/i)).toBeInTheDocument();
  });

  it('renders company name and description', () => {
    render(<CompanyDetailPage />);
    expect(screen.getByRole('heading', { name: 'Acme Events' })).toBeInTheDocument();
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
    expect(screen.getByRole('link', { name: /view user/i })).toHaveAttribute(
      'href',
      '/users/user-1',
    );
  });

  it('shows "no managers" when list is empty', () => {
    mockUseQuery.mockReturnValue({
      data: { company: { ...baseCompany, managers: [] } },
      loading: false,
      error: null,
    });
    render(<CompanyDetailPage />);
    expect(screen.getByText(/no managers assigned/i)).toBeInTheDocument();
  });

  it('renders back to companies link', () => {
    render(<CompanyDetailPage />);
    expect(screen.getByRole('link', { name: /back to companies/i })).toHaveAttribute(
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
});
