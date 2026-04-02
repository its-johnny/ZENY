import { gql } from '@apollo/client';

export const VENUES_QUERY = gql`
  query Venues($companyId: ID!, $pagination: PaginationInput) {
    venues(companyId: $companyId, pagination: $pagination) {
      items {
        id
        name
        address
        capacity
        layoutType
      }
      total
      hasNextPage
      hasPreviousPage
    }
  }
`;

export const VENUE_QUERY = gql`
  query Venue($id: ID!) {
    venue(id: $id) {
      id
      name
      address
      capacity
      layoutType
      latitude
      longitude
      metadata
      createdAt
      updatedAt
    }
  }
`;

export const CREATE_VENUE_MUTATION = gql`
  mutation CreateVenue($input: CreateVenueInput!) {
    createVenue(input: $input) {
      id
      name
      address
      capacity
      layoutType
    }
  }
`;

export const UPDATE_VENUE_MUTATION = gql`
  mutation UpdateVenue($id: ID!, $input: UpdateVenueInput!) {
    updateVenue(id: $id, input: $input) {
      id
      name
      address
      capacity
      layoutType
      updatedAt
    }
  }
`;
