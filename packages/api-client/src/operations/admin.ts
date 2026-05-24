import { gql } from '@apollo/client';

/**
 * Admin-only queries — require SUPERADMIN or SUPPORT global role.
 * Used by the unified web backoffice under apps/web/app/(backoffice)/backoffice.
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
      notificationPreferences {
        email
        push
        sms
      }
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
          managers {
            id
          }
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

// ---------------------------------------------------------------------------
// Admin events listing with search + visibility filter + cursor pagination
// ---------------------------------------------------------------------------

export const ADMIN_EVENTS_QUERY = gql`
  query AdminEvents($search: String, $visibility: EventVisibility, $first: Int, $after: String) {
    events(filter: { search: $search, visibility: $visibility }, first: $first, after: $after) {
      edges {
        node {
          id
          title
          startDate
          endDate
          visibility
          company {
            id
            name
          }
          venue {
            id
            name
          }
          ticketTypes {
            soldCount
          }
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

// ---------------------------------------------------------------------------
// Event orders for admin view
// ---------------------------------------------------------------------------

export const ADMIN_EVENT_ORDERS_QUERY = gql`
  query AdminEventOrders($eventId: ID!, $first: Int, $after: String) {
    eventOrders(eventId: $eventId, first: $first, after: $after) {
      edges {
        node {
          id
          status
          totalAmount
          currency
          tickets {
            id
            status
            ticketType {
              name
            }
          }
          user {
            email
          }
          insertedAt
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

// ---------------------------------------------------------------------------
// Admin ticket detail with scan history
// ---------------------------------------------------------------------------

export const ADMIN_TICKET_QUERY = gql`
  query AdminTicket($id: ID!) {
    ticket(id: $id) {
      id
      status
      qrCodeHash
      validatedAt
      ticketType {
        id
        name
        price
        currency
      }
      event {
        id
        title
      }
      user {
        id
        username
        email
      }
      scanLogs {
        id
        timestamp
        deviceId
        scanMethod
        result
      }
      insertedAt
    }
  }
`;

// ---------------------------------------------------------------------------
// User audit logs (for user detail page)
// ---------------------------------------------------------------------------

export const USER_AUDIT_LOGS_QUERY = gql`
  query UserAuditLogs($userId: ID!, $limit: Int) {
    auditLogs(userId: $userId, limit: $limit, offset: 0) {
      entries {
        id
        action
        resourceType
        resourceId
        metadata
        createdAt
      }
      total
    }
  }
`;

// ---------------------------------------------------------------------------
// Health check for dashboard
// ---------------------------------------------------------------------------

export const HEALTH_CHECK_QUERY = gql`
  query HealthCheck {
    healthCheck {
      api
      database
      redis
      meilisearch
    }
  }
`;

// ---------------------------------------------------------------------------
// Dashboard recent activity
// ---------------------------------------------------------------------------

export const DASHBOARD_RECENT_ACTIVITY_QUERY = gql`
  query DashboardRecentActivity {
    recentUsers: users(first: 5) {
      edges {
        node {
          id
          username
          email
          createdAt
        }
      }
    }
    recentEvents: events(first: 5) {
      edges {
        node {
          id
          title
          company {
            name
          }
          startDate
          createdAt
        }
      }
    }
    recentOrders: orders(first: 5) {
      edges {
        node {
          id
          status
          totalAmount
          currency
          user {
            email
          }
          insertedAt
        }
      }
    }
  }
`;

// ---------------------------------------------------------------------------
// Dashboard stats with 30-day trend comparison
// ---------------------------------------------------------------------------

export const DASHBOARD_STATS_WITH_TRENDS_QUERY = gql`
  query DashboardStatsWithTrends {
    platformStats {
      totalUsers
      totalEvents
      totalCompanies
      totalTickets
      totalOrders
      totalRevenue
    }
    platformStatsTrend {
      usersChange
      companiesChange
      eventsChange
      ticketsChange
    }
  }
`;
