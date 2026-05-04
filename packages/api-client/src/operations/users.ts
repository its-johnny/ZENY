import { gql } from '@apollo/client';

export const CURRENT_USER_QUERY = gql`
  query CurrentUser {
    currentUser {
      id
      email
      username
      phone
      phoneVerified
      avatarUrl
      language
      theme
      notificationPreferences {
        email
        push
        sms
      }
      globalRole
      companyRoles {
        role
        createdAt
        company {
          id
          name
          logoUrl
        }
      }
      verified
      createdAt
      updatedAt
    }
  }
`;

export const UPDATE_PROFILE_MUTATION = gql`
  mutation UpdateProfile($input: UpdateProfileInput!) {
    updateProfile(input: $input) {
      id
      email
      username
      language
      theme
      notificationPreferences {
        email
        push
        sms
      }
    }
  }
`;

export const UPLOAD_AVATAR_MUTATION = gql`
  mutation UploadAvatar($content: String!, $contentType: String!) {
    uploadAvatar(content: $content, contentType: $contentType) {
      id
      avatarUrl
    }
  }
`;

export const MY_SESSIONS_QUERY = gql`
  query MySessions {
    mySessions {
      id
      deviceType
      deviceName
      ipAddress
      lastActiveAt
      createdAt
    }
  }
`;

export const REVOKE_SESSION_MUTATION = gql`
  mutation RevokeSession($sessionId: ID!) {
    revokeSession(sessionId: $sessionId) {
      success
    }
  }
`;
