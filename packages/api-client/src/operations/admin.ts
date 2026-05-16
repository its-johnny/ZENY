import { gql } from '@apollo/client';

/**
 * Admin-only queries — require SUPERADMIN or SUPPORT global role.
 * Used exclusively by apps/backoffice.
 */

export const ADMIN_USERS_QUERY = gql`
  query AdminUsers($search: String, $first: Int, $after: String) {
    users(search: $search, first: $first, after: $after) {
      edges {
        node {
          id
          email
          username
          globalRole
          verified
          createdAt
        }
        cursor
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

export const ADMIN_USER_QUERY = gql`
  query AdminUser($id: ID!) {
    user(id: $id) {
      id
      email
      username
      phone
      phoneVerified
      avatarUrl
      globalRole
      language
      theme
      verified
      createdAt
      updatedAt
      companyRoles {
        role
        createdAt
        company {
          id
          name
        }
      }
    }
  }
`;

export const ADMIN_COMPANIES_QUERY = gql`
  query AdminCompanies($search: String, $first: Int, $after: String) {
    companies(search: $search, first: $first, after: $after) {
      edges {
        node {
          id
          name
          contactEmail
          website
          logoUrl
          createdAt
        }
        cursor
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

export const ADMIN_COMPANY_QUERY = gql`
  query AdminCompany($id: ID!) {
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
        email
        username
        avatarUrl
        role
      }
    }
  }
`;

export const AUDIT_LOGS_QUERY = gql`
  query AuditLogs(
    $userId: ID
    $resourceType: String
    $action: String
    $from: String
    $to: String
    $limit: Int
    $offset: Int
  ) {
    auditLogs(
      userId: $userId
      resourceType: $resourceType
      action: $action
      from: $from
      to: $to
      limit: $limit
      offset: $offset
    ) {
      entries {
        id
        action
        resourceType
        resourceId
        metadata
        createdAt
        user {
          id
          email
          username
        }
      }
      total
      hasNextPage
    }
  }
`;

export const UPDATE_GLOBAL_ROLE_MUTATION = gql`
  mutation UpdateGlobalRole($userId: ID!, $role: GlobalRole!) {
    updateGlobalRole(userId: $userId, role: $role) {
      id
      globalRole
    }
  }
`;

export const PLATFORM_STATS_QUERY = gql`
  query PlatformStats {
    platformStats {
      totalUsers
      totalEvents
      eventsPublished
      eventsDraft
      eventsArchived
      totalCompanies
      totalTickets
      ticketsActive
      ticketsUsed
      ticketsCancelled
      totalOrders
      ordersPaid
      ordersPending
      ordersExpired
      totalRevenue
    }
  }
`;
