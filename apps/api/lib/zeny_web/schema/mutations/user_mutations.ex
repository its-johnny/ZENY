defmodule ZenyWeb.Schema.Mutations.UserMutations do
  @moduledoc """
  GraphQL mutation definitions for user profile management.

  Requirements: 8.1, 8.2, 8.4, 35.3, 62.4
  """

  use Absinthe.Schema.Notation

  alias ZenyWeb.Resolvers.AdminResolver
  alias ZenyWeb.Resolvers.ProfileResolver

  object :user_mutations do
    @desc "Update the authenticated user's profile (username, language, theme, notification preferences)"
    field :update_profile, non_null(:user) do
      arg :input, non_null(:update_profile_input)
      resolve &ProfileResolver.update_profile/3
    end

    @desc "Update the authenticated user's notification preferences (channels and types)"
    field :update_notification_preferences, non_null(:user) do
      arg :input, non_null(:notification_preferences_input)
      resolve &ProfileResolver.update_notification_preferences/3
    end

    @desc "Upload an avatar image for the authenticated user (base64-encoded, max 5MB, JPEG/PNG/WebP)"
    field :upload_avatar, non_null(:user) do
      @desc "Base64-encoded file content"
      arg :content, non_null(:string)
      @desc "MIME type: image/jpeg, image/png, or image/webp"
      arg :content_type, non_null(:string)
      resolve &ProfileResolver.upload_avatar/3
    end

    @desc "Request an email change — stores pending_email, sends verification (requires auth)"
    field :request_email_change, non_null(:boolean) do
      arg :new_email, non_null(:string)
      resolve &ProfileResolver.request_email_change/3
    end

    @desc "Queue a GDPR data export — user receives an email with a download link within 48 hours (requires auth)"
    field :export_data, non_null(:string) do
      resolve &ProfileResolver.export_data/3
    end

    @desc "Delete the authenticated user's account after password confirmation (requires auth)"
    field :delete_account, non_null(:boolean) do
      arg :password, non_null(:string)
      resolve &ProfileResolver.delete_account/3
    end

    @desc "Revoke an active session by ID, invalidating its refresh tokens (requires auth)"
    field :revoke_session, non_null(:boolean) do
      arg :session_id, non_null(:id)
      resolve &ProfileResolver.revoke_session/3
    end

    @desc "Update a user's global role (SUPERADMIN only)"
    field :update_global_role, non_null(:user) do
      arg :user_id, non_null(:id)
      arg :role, non_null(:global_role)
      middleware ZenyWeb.Middleware.RequireRole, "SUPERADMIN"
      resolve &AdminResolver.update_global_role/3
    end
  end
end
