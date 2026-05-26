import { gql } from '@apollo/client';

export const EVENTS_QUERY = gql`
  query Events($filter: EventsFilterInput, $first: Int, $after: String) {
    events(filter: $filter, first: $first, after: $after) {
      edges {
        node {
          id
          title
          description
          category
          tags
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
            address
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

export const EVENT_QUERY = gql`
  query Event($id: ID!) {
    event(id: $id) {
      id
      title
      description
      category
      tags
      startDate
      endDate
      visibility
      metadata
      company {
        id
        name
        logoUrl
      }
      venue {
        id
        name
        address
        capacity
        layoutType
        latitude
        longitude
      }
      createdAt
      updatedAt
    }
  }
`;

export const CREATE_EVENT_MUTATION = gql`
  mutation CreateEvent($companyId: ID!, $input: CreateEventInput!) {
    createEvent(companyId: $companyId, input: $input) {
      id
      title
      visibility
      startDate
      endDate
    }
  }
`;

export const UPDATE_EVENT_MUTATION = gql`
  mutation UpdateEvent($eventId: ID!, $input: UpdateEventInput!) {
    updateEvent(eventId: $eventId, input: $input) {
      id
      title
      description
      category
      tags
      startDate
      endDate
      visibility
      updatedAt
    }
  }
`;

export const PUBLISH_EVENT_MUTATION = gql`
  mutation PublishEvent($eventId: ID!) {
    publishEvent(eventId: $eventId) {
      id
      visibility
    }
  }
`;

export const ARCHIVE_EVENT_MUTATION = gql`
  mutation ArchiveEvent($eventId: ID!) {
    archiveEvent(eventId: $eventId) {
      id
      visibility
    }
  }
`;

export const SEARCH_EVENTS_QUERY = gql`
  query SearchEvents($search: String, $filter: EventsFilterInput, $first: Int, $after: String) {
    searchEvents(search: $search, filter: $filter, first: $first, after: $after) {
      edges {
        node {
          id
          title
          startDate
          venue {
            id
            name
            address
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

/**
 * Query for manager's company events — includes all visibility states (draft, published, archived).
 * Used by mobile-manager events list screen.
 */
export const MY_COMPANY_EVENTS_QUERY = gql`
  query MyCompanyEvents($first: Int, $after: String) {
    myCompanyEvents(first: $first, after: $after) {
      edges {
        node {
          id
          title
          startDate
          endDate
          visibility
          venue {
            id
            name
          }
          company {
            id
            name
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
