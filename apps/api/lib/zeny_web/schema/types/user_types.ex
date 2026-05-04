defmodule ZenyWeb.Schema.Types.UserTypes do
  @moduledoc """
  GraphQL input types for user profile management.

  Requirements: 8.1, 8.2, 8.4, 35.1, 62.1, 62.2, 62.3, 62.4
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

  @desc "Input for notification preferences (channels and types)"
  input_object :notification_preferences_input do
    @desc "Enable/disable email notifications"
    field :email, :boolean
    @desc "Enable/disable push notifications"
    field :push, :boolean
    @desc "Enable/disable SMS notifications"
    field :sms, :boolean
    @desc "Per-type notification preferences"
    field :types, :notification_type_preferences_input
  end

  @desc "Input for per-type notification preferences"
  input_object :notification_type_preferences_input do
    @desc "Account-related notifications (security alerts, profile changes)"
    field :account, :boolean
    @desc "Event-related notifications (new events, reminders)"
    field :events, :boolean
    @desc "Marketing communications (promotions, newsletters)"
    field :marketing, :boolean
  end
end
