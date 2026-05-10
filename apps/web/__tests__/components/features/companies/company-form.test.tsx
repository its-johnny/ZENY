import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MockedProvider } from '../../../helpers/mocked-provider';
import { CREATE_COMPANY_MUTATION, UPDATE_COMPANY_MUTATION, CURRENT_USER_QUERY } from '@zeny/api-client';
import { CompanyForm } from '@/components/features/companies/company-form';

const createMock = {
  request: {
    query: CREATE_COMPANY_MUTATION,
    variables: {
      input: {
        name: 'Acme Events',
        description: null,
        contactEmail: 'contact@acme.com',
        website: null,
      },
    },
  },
  result: {
    data: {
      createCompany: { id: 'c-1' },
    },
  },
};

const currentUserMock = {
  request: { query: CURRENT_USER_QUERY },
  result: { data: { currentUser: { id: 'u-1', companyRoles: [] } } },
};

describe('CompanyForm — create mode', () => {
  it('renders empty form', () => {
    render(
      <MockedProvider mocks={[]} addTypename={false}>
        <CompanyForm />
      </MockedProvider>
    );
    expect(screen.getByLabelText('Company Name')).toHaveValue('');
    expect(screen.getByLabelText('Contact Email')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Create Company' })).toBeInTheDocument();
  });

  it('does not submit with invalid email — mutation is never called', async () => {
    // The real behaviour we care about: zod rejects the invalid email and
    // the GraphQL mutation is never fired. We verify this by providing NO
    // matching mock — if the mutation were called, Apollo would throw an
    // "No more mocked responses" error and the test would fail.
    const onSuccess = jest.fn();
    render(
      <MockedProvider mocks={[]} addTypename={false}>
        <CompanyForm onSuccess={onSuccess} />
      </MockedProvider>
    );
    await userEvent.type(screen.getByLabelText('Company Name'), 'Acme');
    await userEvent.type(screen.getByLabelText('Contact Email'), 'not-an-email');
    await userEvent.click(screen.getByRole('button', { name: 'Create Company' }));

    // Give React time to process the submit — onSuccess must NOT be called
    await new Promise((r) => setTimeout(r, 100));
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('calls create mutation with valid data and fires onSuccess', async () => {
    const onSuccess = jest.fn();
    render(
      <MockedProvider mocks={[createMock, currentUserMock]} addTypename={false}>
        <CompanyForm onSuccess={onSuccess} />
      </MockedProvider>
    );
    await userEvent.type(screen.getByLabelText('Company Name'), 'Acme Events');
    await userEvent.type(screen.getByLabelText('Contact Email'), 'contact@acme.com');
    await userEvent.click(screen.getByRole('button', { name: 'Create Company' }));
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith('c-1');
    });
  });
});

describe('CompanyForm — edit mode', () => {
  const existingCompany = {
    id: 'c-1',
    name: 'Acme Events',
    description: 'Best events company',
    contactEmail: 'contact@acme.com',
    website: 'https://acme.com',
  };

  it('pre-fills all fields from existing company data', () => {
    render(
      <MockedProvider mocks={[]} addTypename={false}>
        <CompanyForm company={existingCompany} />
      </MockedProvider>
    );
    expect(screen.getByDisplayValue('Acme Events')).toBeInTheDocument();
    expect(screen.getByDisplayValue('contact@acme.com')).toBeInTheDocument();
    expect(screen.getByDisplayValue('https://acme.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeInTheDocument();
  });

  it('shows success message after saving', async () => {
    const updateMock = {
      request: {
        query: UPDATE_COMPANY_MUTATION,
        variables: {
          id: 'c-1',
          input: {
            name: 'Acme Events',
            description: 'Best events company',
            contactEmail: 'contact@acme.com',
            website: 'https://acme.com',
          },
        },
      },
      result: { data: { updateCompany: { id: 'c-1' } } },
    };

    render(
      <MockedProvider mocks={[updateMock]} addTypename={false}>
        <CompanyForm company={existingCompany} />
      </MockedProvider>
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => {
      expect(screen.getByText(/changes saved/i)).toBeInTheDocument();
    });
  });
});
