import { render, screen } from '@testing-library/react';
import { EventVisibilityBadge } from '@/components/features/events/event-visibility-badge';

describe('EventVisibilityBadge', () => {
  it('renders DRAFT label', () => {
    render(<EventVisibilityBadge visibility="DRAFT" />);
    expect(screen.getByText('Draft')).toBeInTheDocument();
  });

  it('renders PUBLISHED label', () => {
    render(<EventVisibilityBadge visibility="PUBLISHED" />);
    expect(screen.getByText('Published')).toBeInTheDocument();
  });

  it('renders ARCHIVED label', () => {
    render(<EventVisibilityBadge visibility="ARCHIVED" />);
    expect(screen.getByText('Archived')).toBeInTheDocument();
  });

  it('applies yellow styles for DRAFT', () => {
    const { container } = render(<EventVisibilityBadge visibility="DRAFT" />);
    expect(container.firstChild).toHaveClass('bg-yellow-100');
  });

  it('applies green styles for PUBLISHED', () => {
    const { container } = render(<EventVisibilityBadge visibility="PUBLISHED" />);
    expect(container.firstChild).toHaveClass('bg-green-100');
  });
});
