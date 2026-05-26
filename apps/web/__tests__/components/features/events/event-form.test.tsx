import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MockedProvider } from '../../../helpers/mocked-provider';
import { VENUES_QUERY, CREATE_EVENT_MUTATION } from '@zeny/api-client';
import { EventForm } from '@/components/features/events/event-form';

const COMPANY_ID = 'company-1';

const venuesMock = {
  request: {
    query: VENUES_QUERY,
    variables: { companyId: COMPANY_ID, first: 100 },
  },
  result: {
    data: {
      venues: {
        edges: [
          {
            node: { id: 'v1', name: 'Main Stage', address: '123 Main St' },
            cursor: 'cursor-1',
          },
        ],
        pageInfo: { hasNextPage: false, endCursor: null },
      },
    },
  },
};

const emptyVenuesMock = {
  request: {
    query: VENUES_QUERY,
    variables: { companyId: COMPANY_ID, first: 100 },
  },
  result: {
    data: {
      venues: {
        edges: [],
        pageInfo: { hasNextPage: false, endCursor: null },
      },
    },
  },
};

function renderForm(mocks = [venuesMock]) {
  return render(
    <MockedProvider mocks={mocks} addTypename={false}>
      <EventForm companyId={COMPANY_ID} />
    </MockedProvider>
  );
}

describe('EventForm', () => {
  it('renders all form fields', () => {
    renderForm();
    expect(screen.getByLabelText('Event Title')).toBeInTheDocument();
    expect(screen.getByLabelText('Description')).toBeInTheDocument();
    expect(screen.getByLabelText('Category')).toBeInTheDocument();
    expect(screen.getByLabelText('Tags')).toBeInTheDocument();
    expect(screen.getByLabelText('Start Date & Time')).toBeInTheDocument();
    expect(screen.getByLabelText('End Date & Time')).toBeInTheDocument();
  });

  it('shows venues in select after loading', async () => {
    renderForm();
    await waitFor(() => {
      expect(screen.getByRole('option', { name: /Main Stage/ })).toBeInTheDocument();
    });
  });

  it('shows no-venues message when company has none', async () => {
    renderForm([emptyVenuesMock]);
    await waitFor(() => {
      expect(
        screen.getByText(/No venues found/)
      ).toBeInTheDocument();
    });
  });

  it('shows validation error when title is missing', async () => {
    renderForm();
    await screen.findByRole('option', { name: /Main Stage/ });
    await userEvent.click(screen.getByRole('button', { name: 'Create Event' }));
    await waitFor(() => {
      expect(screen.getByText(/at least 2 characters/i)).toBeInTheDocument();
    });
  });

  it('pre-fills fields in edit mode', async () => {
    const event = {
      id: 'evt-1',
      title: 'Jazz Night',
      description: 'A smooth evening',
      category: 'Music',
      tags: ['jazz', 'live'],
      startDate: '2025-08-01T20:00:00Z',
      endDate: '2025-08-01T23:00:00Z',
      venue: { id: 'v1', name: 'Main Stage', address: '123 Main St' },
    };

    render(
      <MockedProvider mocks={[venuesMock]} addTypename={false}>
        <EventForm companyId={COMPANY_ID} event={event} />
      </MockedProvider>
    );

    expect(screen.getByDisplayValue('Jazz Night')).toBeInTheDocument();
    expect(screen.getByDisplayValue('A smooth evening')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Music')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });
});
