import { gql } from '@apollo/client';

export const COMPANY_WITH_MANAGERS_QUERY = gql`
  query CompanyWithManagers($id: ID!) {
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
      managers {
        id
        role
        createdAt
        user {
          id
          email
          username
          avatarUrl
        }
      }
    }
  }
`;

export const UPLOAD_COMPANY_LOGO_MUTATION = gql`
  mutation UploadCompanyLogo($companyId: ID!, $file: Upload!) {
    uploadCompanyLogo(companyId: $companyId, file: $file) {
      id
      logoUrl
    }
  }
`;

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

/**
 * Query for the current user's primary company — used by mobile-manager company screen.
 * Returns company info + manager list.
 */
export const MY_COMPANY_QUERY = gql`
  query MyCompany {
    myCompany {
      id
      name
      description
      contactEmail
      website
      managers {
        id
        role
        user {
          id
          username
          email
        }
      }
    }
  }
`;
