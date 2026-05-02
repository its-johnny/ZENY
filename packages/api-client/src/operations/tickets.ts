import { gql } from '@apollo/client';

export const MY_TICKETS_QUERY = gql`
  query MyTickets($first: Int, $after: String) {
    myTickets(first: $first, after: $after) {
      edges {
        node {
          id
          status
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
          ticketType {
            id
            name
            price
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

export const TICKET_QUERY = gql`
  query Ticket($id: ID!) {
    ticket(id: $id) {
      id
      status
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
      ticketType {
        id
        name
        price
      }
      qrCode
      createdAt
    }
  }
`;
