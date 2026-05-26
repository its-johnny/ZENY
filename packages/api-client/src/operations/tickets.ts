import { gql } from '@apollo/client';

// ---------------------------------------------------------------------------
// Ticket types catalog
// ---------------------------------------------------------------------------

export const EVENT_TICKET_TYPES_QUERY = gql`
  query EventTicketTypes($eventId: ID!) {
    eventTicketTypes(eventId: $eventId) {
      id
      name
      description
      price
      currency
      quantity
      soldCount
      available
      saleStart
      saleEnd
      eventId
    }
  }
`;

// ---------------------------------------------------------------------------
// Purchase
// ---------------------------------------------------------------------------

export const PURCHASE_TICKETS_MUTATION = gql`
  mutation PurchaseTickets($input: PurchaseTicketsInput!) {
    purchaseTickets(input: $input) {
      id
      totalAmount
      currency
      status
      paymentProvider
      paymentId
      clientSecret
      expiresAt
      eventId
      tickets {
        id
        status
        qrCodeHash
      }
    }
  }
`;

export const CANCEL_TICKET_MUTATION = gql`
  mutation CancelTicket($id: ID!) {
    cancelTicket(id: $id) {
      id
      status
    }
  }
`;

/**
 * Confirms an order in DEMO mode (no Stripe). Requires the backend to run with
 * DEMO_MODE enabled. Used by web and mobile demo checkout so a live demo never
 * depends on Stripe being reachable.
 */
export const CONFIRM_DEMO_ORDER_MUTATION = gql`
  mutation ConfirmDemoOrder($orderId: ID!) {
    confirmDemoOrder(orderId: $orderId) {
      id
      status
      totalAmount
      currency
      eventId
      tickets {
        id
        status
      }
    }
  }
`;

// ---------------------------------------------------------------------------
// User-facing ticket queries
// ---------------------------------------------------------------------------

/**
 * Returns the current user's tickets as a Relay connection (`first` / `after`).
 */
export const MY_TICKETS_QUERY = gql`
  query MyTickets($first: Int, $after: String) {
    myTickets(first: $first, after: $after) {
      edges {
        node {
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
            startDate
            venue {
              id
              name
              address
            }
          }
          insertedAt
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

/** Flatten a Relay ticket connection into an array of ticket nodes. */
export function flattenMyTickets<T>(
  connection: { edges?: Array<{ node: T } | null> | null } | null | undefined,
): T[] {
  return connection?.edges?.map((edge) => edge?.node).filter((node): node is T => node != null) ?? [];
}

export const TICKET_QUERY = gql`
  query Ticket($id: ID!) {
    ticket(id: $id) {
      id
      status
      qrCodeHash
      currentQrPayload {
        payload
        expiresAt
      }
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
        startDate
        venue {
          id
          name
          address
        }
      }
      insertedAt
    }
  }
`;

export const MY_ORDERS_QUERY = gql`
  query MyOrders($limit: Int, $offset: Int) {
    myOrders(limit: $limit, offset: $offset) {
      id
      totalAmount
      currency
      status
      eventId
      tickets {
        id
        status
      }
      insertedAt
    }
  }
`;

/**
 * Fetches a single order by ID (owner only). Used by the purchase confirmation
 * screen to poll a specific order instead of scanning the whole order list.
 */
export const ORDER_QUERY = gql`
  query Order($id: ID!) {
    order(id: $id) {
      id
      totalAmount
      currency
      status
      eventId
      tickets {
        id
        status
      }
      insertedAt
    }
  }
`;

// ---------------------------------------------------------------------------
// Manager: ticket types CRUD
// ---------------------------------------------------------------------------

export const CREATE_TICKET_TYPE_MUTATION = gql`
  mutation CreateTicketType($eventId: ID!, $input: CreateTicketTypeInput!) {
    createTicketType(eventId: $eventId, input: $input) {
      id
      name
      price
      currency
      quantity
      soldCount
      available
    }
  }
`;

export const UPDATE_TICKET_TYPE_MUTATION = gql`
  mutation UpdateTicketType($id: ID!, $input: UpdateTicketTypeInput!) {
    updateTicketType(id: $id, input: $input) {
      id
      name
      price
      quantity
    }
  }
`;

export const DELETE_TICKET_TYPE_MUTATION = gql`
  mutation DeleteTicketType($id: ID!) {
    deleteTicketType(id: $id) {
      id
    }
  }
`;

// ---------------------------------------------------------------------------
// Scanner tokens (manager dashboard)
// ---------------------------------------------------------------------------

export const SCANNER_TOKENS_QUERY = gql`
  query ScannerTokens($eventId: ID!) {
    scannerTokens(eventId: $eventId) {
      id
      label
      entranceZone
      validFrom
      validUntil
      revokedAt
      scanCount
      lastUsedAt
    }
  }
`;

export const CREATE_SCANNER_TOKEN_MUTATION = gql`
  mutation CreateScannerToken($eventId: ID!, $input: CreateScannerTokenInput!) {
    createScannerToken(eventId: $eventId, input: $input) {
      scannerToken {
        id
        label
        entranceZone
        validFrom
        validUntil
      }
      rawToken
    }
  }
`;

export const REVOKE_SCANNER_TOKEN_MUTATION = gql`
  mutation RevokeScannerToken($id: ID!) {
    revokeScannerToken(id: $id) {
      id
      revokedAt
    }
  }
`;
