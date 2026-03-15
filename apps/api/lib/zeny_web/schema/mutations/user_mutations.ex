defmodule ZenyWeb.Schema.Mutations.UserMutations do
  @moduledoc """
  GraphQL mutation definitions for user profile management.

  Requirements: 8.1, 8.2, 8.4, 35.3
  """

  use Absinthe.Schema.Notation

  alias ZenyWeb.Resolvers.ProfileResolver

  object :user_mutations do
    @desc "Update the authenticated user's profile (username, language, theme, notification preferences)"
    field :update_profile, non_null(:user) do
      arg :input, non_null(:update_profile_input)
      resolve &ProfileResolver.update_profile/3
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
  end
end
