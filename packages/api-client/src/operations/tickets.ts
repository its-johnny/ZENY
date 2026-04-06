import { gql } from '@apollo/client';

export const MY_TICKETS_QUERY = gql`
  query MyTickets($pagination: PaginationInput) {
    myTickets(pagination: $pagination) {
      items {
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
      total
      hasNextPage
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
