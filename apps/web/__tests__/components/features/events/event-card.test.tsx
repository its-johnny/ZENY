import { render, screen } from '@testing-library/react';
import { EventCard } from '@/components/features/events/event-card';

const baseProps = {
  id: 'evt-1',
  title: 'Summer Music Festival',
  startDate: '2025-07-01T18:00:00Z',
  endDate: '2025-07-01T23:00:00Z',
  companyName: 'Acme Events',
};

describe('EventCard', () => {
  it('renders title and company name', () => {
    render(<EventCard {...baseProps} />);
    expect(screen.getByText('Summer Music Festival')).toBeInTheDocument();
    expect(screen.getByText('Acme Events')).toBeInTheDocument();
  });

  it('renders category badge when provided', () => {
    render(<EventCard {...baseProps} category="Music" />);
    expect(screen.getByText('Music')).toBeInTheDocument();
  });

  it('does not render category badge when omitted', () => {
    render(<EventCard {...baseProps} />);
    expect(screen.queryByText('Music')).not.toBeInTheDocument();
  });

  it('renders description when provided', () => {
    render(<EventCard {...baseProps} description="A great outdoor festival" />);
    expect(screen.getByText('A great outdoor festival')).toBeInTheDocument();
  });

  it('renders venue name and includes address in accessible label when provided', () => {
    render(<EventCard {...baseProps} venueName="Main Stage" venueAddress="123 Main St" />);
    expect(screen.getByText(/Main Stage/)).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute(
      'aria-label',
      expect.stringContaining('123 Main St'),
    );
  });

  it('links to the correct event detail URL', () => {
    render(<EventCard {...baseProps} />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/events/evt-1');
  });
});
