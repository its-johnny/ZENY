import { gql } from '@apollo/client';

export const CREATE_COMPANY_MUTATION = gql`
  mutation CreateCompany($input: CreateCompanyInput!) {
    createCompany(input: $input) {
      id
      name
      description
      logoUrl
      contactEmail
      website
      createdAt
    }
  }
`;

export const UPDATE_COMPANY_MUTATION = gql`
  mutation UpdateCompany($id: ID!, $input: UpdateCompanyInput!) {
    updateCompany(id: $id, input: $input) {
      id
      name
      description
      logoUrl
      contactEmail
      website
      updatedAt
    }
  }
`;

export const COMPANY_QUERY = gql`
  query Company($id: ID!) {
    company(id: $id) {
      id
      name
      description
      logoUrl
      contactEmail
      website
      settings
      createdAt
      updatedAt
    }
  }
`;

export const INVITE_MANAGER_MUTATION = gql`
  mutation InviteManager($input: InviteManagerInput!) {
    inviteManager(input: $input) {
      success
    }
  }
`;

export const REMOVE_MANAGER_MUTATION = gql`
  mutation RemoveManager($companyId: ID!, $userId: ID!) {
    removeManager(companyId: $companyId, userId: $userId) {
      success
    }
  }
`;
