import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HealthDashboard } from '@/components/admin/health-dashboard';

// ---------------------------------------------------------------------------
// Mock global fetch
// ---------------------------------------------------------------------------

const mockFetch = jest.fn();
global.fetch = mockFetch;

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const healthyResponse = {
  status: 'healthy',
  timestamp: '2024-06-01T10:00:00Z',
  services: {
    database: { status: 'healthy' },
    redis: { status: 'healthy' },
    meilisearch: { status: 'healthy' },
    api: { status: 'healthy' },
  },
};

const degradedResponse = {
  status: 'degraded',
  timestamp: '2024-06-01T10:00:00Z',
  services: {
    database: { status: 'healthy' },
    redis: { status: 'unhealthy', error: 'Connection refused' },
    meilisearch: { status: 'healthy' },
    api: { status: 'healthy' },
  },
};

function mockHealthResponse(data: object, ok = true) {
  mockFetch.mockResolvedValue({
    ok,
    json: () => Promise.resolve(data),
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('HealthDashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders the heading', async () => {
    mockHealthResponse(healthyResponse);
    render(<HealthDashboard />);
    expect(screen.getByRole('heading', { name: /system health/i })).toBeInTheDocument();
    await screen.findAllByText('OK');
  });

  it('shows loading state initially', () => {
    mockFetch.mockReturnValue(new Promise(() => {}));
    render(<HealthDashboard />);
    expect(screen.getByRole('button', { name: /refresh/i })).toBeDisabled();
  });

  it('shows OK status when all services are healthy', async () => {
    mockHealthResponse(healthyResponse);
    render(<HealthDashboard />);
    // All 4 cards show OK when healthy
    expect(await screen.findAllByText('OK')).toHaveLength(4);
  });

  it('shows DEGRADED when a service is unhealthy', async () => {
    mockHealthResponse(degradedResponse);
    render(<HealthDashboard />);
    expect(await screen.findByText('DEGRADED')).toBeInTheDocument();
  });

  it('shows ERROR card for unhealthy service', async () => {
    mockHealthResponse(degradedResponse);
    render(<HealthDashboard />);
    expect((await screen.findAllByText('ERROR')).length).toBeGreaterThanOrEqual(1);
  });

  it('shows unreachable banner when fetch fails', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'));
    render(<HealthDashboard />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/unable to reach/i)).toBeInTheDocument();
  });

  it('shows UNREACHABLE status when fetch fails', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'));
    render(<HealthDashboard />);
    expect(await screen.findByText('UNREACHABLE')).toBeInTheDocument();
  });

  it('renders the Refresh button after load', async () => {
    mockHealthResponse(healthyResponse);
    render(<HealthDashboard />);
    expect(await screen.findByRole('button', { name: /refresh health status/i })).toBeInTheDocument();
    await screen.findAllByText('OK');
  });

  it('re-fetches on Refresh click', async () => {
    mockHealthResponse(healthyResponse);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<HealthDashboard />);

    // Wait for initial load to complete
    await screen.findAllByText('OK');
    mockHealthResponse(healthyResponse);
    await user.click(screen.getByRole('button', { name: /refresh health status/i }));

    await screen.findAllByText('OK');
    // fetch called at least twice: initial + manual refresh
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('shows service cards for Database, Redis, Meilisearch', async () => {
    mockHealthResponse(healthyResponse);
    render(<HealthDashboard />);
    await screen.findAllByText('OK');
    expect(screen.getByText('Database')).toBeInTheDocument();
    expect(screen.getByText('Redis')).toBeInTheDocument();
    expect(screen.getByText('Meilisearch')).toBeInTheDocument();
  });
});
