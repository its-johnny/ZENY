defmodule ZenyWeb.Schema.Types.UserTypes do
  @moduledoc """
  GraphQL input types for user profile management.

  Requirements: 8.1, 8.2, 8.4, 35.1
  """

  use Absinthe.Schema.Notation

  @desc "Input for updating a user's profile"
  input_object :update_profile_input do
    @desc "New username (3–50 characters, must be unique)"
    field :username, :string
    @desc "Interface language: ES or EN"
    field :language, :language
    @desc "Interface theme: dark or light"
    field :theme, :theme
    @desc "Notification preferences"
    field :notification_preferences, :notification_preferences_input
  end

  @desc "Input for notification preferences"
  input_object :notification_preferences_input do
    field :email, :boolean
    field :push, :boolean
    field :sms, :boolean
  end
end
