import { render, screen } from '@testing-library/react';
import { StatsCard } from '@/components/admin/stats-card';

describe('StatsCard', () => {
  it('renders the title', () => {
    render(<StatsCard title="Database" value="OK" />);
    expect(screen.getByText('Database')).toBeInTheDocument();
  });

  it('renders the value', () => {
    render(<StatsCard title="Database" value="OK" />);
    expect(screen.getByText('OK')).toBeInTheDocument();
  });

  it('renders a numeric value', () => {
    render(<StatsCard title="Total Requests" value={42000} />);
    expect(screen.getByText('42000')).toBeInTheDocument();
  });

  it('renders the description when provided', () => {
    render(<StatsCard title="Database" value="OK" description="12ms latency" />);
    expect(screen.getByText('12ms latency')).toBeInTheDocument();
  });

  it('does not render description when not provided', () => {
    render(<StatsCard title="Database" value="OK" />);
    expect(screen.queryByText(/latency/i)).not.toBeInTheDocument();
  });

  it('applies ok status color class', () => {
    render(<StatsCard title="Status" value="OK" status="ok" />);
    const valueEl = screen.getByText('OK');
    expect(valueEl).toHaveClass('text-green-400');
  });

  it('applies degraded status color class', () => {
    render(<StatsCard title="Status" value="DEGRADED" status="degraded" />);
    const valueEl = screen.getByText('DEGRADED');
    expect(valueEl).toHaveClass('text-yellow-400');
  });

  it('applies error status color class', () => {
    render(<StatsCard title="Status" value="ERROR" status="error" />);
    const valueEl = screen.getByText('ERROR');
    expect(valueEl).toHaveClass('text-destructive');
  });

  it('uses default foreground color when no status provided', () => {
    render(<StatsCard title="Uptime" value="24h" />);
    const valueEl = screen.getByText('24h');
    expect(valueEl).toHaveClass('text-foreground');
  });
});
