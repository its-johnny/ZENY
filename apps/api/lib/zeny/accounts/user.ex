defmodule Zeny.Accounts.User do
  use Ecto.Schema
  import Ecto.Changeset

  @moduledoc "User account schema and changesets."

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "users" do
    field :email, :string
    field :username, :string
    field :password, :string, virtual: true
    field :password_hash, :string
    field :phone, :string
    field :phone_verified, :boolean, default: false
    field :avatar_url, :string
    field :language, :string, default: "ES"
    field :theme, :string, default: "dark"
    field :notification_preferences, :map,
      default: %{
        "email" => true,
        "push" => true,
        "sms" => false,
        "types" => %{"account" => true, "events" => true, "marketing" => false}
      }
    field :global_role, :string, default: "USER"
    field :pending_email, :string
    field :unsubscribe_token, :string
    field :verified_at, :utc_datetime
    field :locked_until, :utc_datetime
    field :failed_login_attempts, :integer, default: 0

    has_many :user_company_roles, Zeny.Accounts.UserCompanyRole

    timestamps(type: :utc_datetime)
  end

  @doc "Changeset for user registration."
  def registration_changeset(user, attrs) do
    user
    |> cast(attrs, [:email, :username, :password, :phone, :language, :theme])
    |> validate_required([:email, :username, :password])
    |> validate_format(:email, ~r/^[^\s]+@[^\s]+\.[^\s]+$/, message: "must be a valid email address")
    |> validate_length(:username, min: 3, max: 50)
    |> validate_length(:password, min: 8, max: 72)
    |> validate_password_strength()
    |> unique_constraint(:email)
    |> unique_constraint(:username)
    |> hash_password()
  end

  defp validate_password_strength(changeset) do
    password = get_change(changeset, :password)
    do_validate_password_strength(changeset, password)
  end

  defp do_validate_password_strength(changeset, nil), do: changeset

  defp do_validate_password_strength(changeset, password) do
    changeset
    |> check_password_rule(password, ~r/[A-Z]/, "must contain at least one uppercase letter")
    |> check_password_rule(password, ~r/[a-z]/, "must contain at least one lowercase letter")
    |> check_password_rule(password, ~r/[0-9]/, "must contain at least one number")
  end

  defp check_password_rule(changeset, password, pattern, message) do
    if String.match?(password, pattern),
      do: changeset,
      else: add_error(changeset, :password, message)
  end

  defp hash_password(%Ecto.Changeset{valid?: true, changes: %{password: password}} = changeset) do
    changeset
    |> put_change(:password_hash, Bcrypt.hash_pwd_salt(password, log_rounds: 12))
    |> delete_change(:password)
  end

  defp hash_password(changeset), do: changeset

  @doc """
  Changeset for OAuth-based user registration.

  Accepts `verified_at` and `avatar_url` in addition to standard fields.
  The password is a randomly generated secure string (not user-chosen), so
  strength validation is skipped — the user will authenticate via OAuth only.
  """
  def oauth_registration_changeset(user, attrs) do
    user
    |> cast(attrs, [:email, :username, :password, :avatar_url, :verified_at, :language, :theme])
    |> validate_required([:email, :username, :password])
    |> validate_format(:email, ~r/^[^\s]+@[^\s]+\.[^\s]+$/, message: "must be a valid email address")
    |> validate_length(:username, min: 3, max: 50)
    |> validate_length(:password, min: 8, max: 72)
    |> unique_constraint(:email)
    |> unique_constraint(:username)
    |> hash_password()
  end

  @doc "Changeset for updating lockout fields (failed_login_attempts, locked_until)."
  def lockout_changeset(user, attrs) do
    cast(user, attrs, [:failed_login_attempts, :locked_until])
  end

  @doc "Changeset for marking a user's phone as verified."
  def phone_verified_changeset(user, attrs) do
    cast(user, attrs, [:phone_verified, :phone])
  end

  @doc "Changeset for updating a user's password (e.g. after a password reset)."
  def password_changeset(user, attrs) do
    user
    |> cast(attrs, [:password])
    |> validate_required([:password])
    |> validate_length(:password, min: 8, max: 72)
    |> validate_password_strength()
    |> hash_password()
  end

  @doc """
  Changeset for updating a user's profile fields.

  Allows updating: username, language, theme, notification_preferences.
  Email changes are intentionally excluded — they require a separate
  email-verification flow (see `email_change_changeset/2`).
  Phone changes are excluded — they require OTP verification.
  """
  def profile_changeset(user, attrs) do
    user
    |> cast(attrs, [:username, :language, :theme, :notification_preferences])
    |> validate_length(:username, min: 3, max: 50)
    |> validate_inclusion(:language, ["ES", "EN"])
    |> validate_inclusion(:theme, ["dark", "light"])
    |> validate_notification_preferences()
    |> unique_constraint(:username)
  end

  @doc """
  Changeset for initiating an email change.

  Stores the new email in `pending_email` (not yet applied). The email is
  applied only after the user verifies ownership via a verification link.
  """
  def email_change_changeset(user, attrs) do
    user
    |> cast(attrs, [:pending_email])
    |> validate_required([:pending_email])
    |> validate_format(:pending_email, ~r/^[^\s]+@[^\s]+\.[^\s]+$/,
      message: "must be a valid email address"
    )
    |> unique_constraint(:email, name: :users_email_index, message: "has already been taken")
  end

  @doc "Changeset for updating a user's avatar URL."
  def avatar_changeset(user, attrs) do
    cast(user, attrs, [:avatar_url])
  end

  @doc "Changeset for updating a user's global role (SUPERADMIN only)."
  @spec global_role_changeset(%__MODULE__{}, map()) :: Ecto.Changeset.t()
  def global_role_changeset(user, attrs) do
    user
    |> cast(attrs, [:global_role])
    |> validate_required([:global_role])
    |> validate_inclusion(:global_role, ["USER", "SUPPORT", "SUPERADMIN"])
  end

  @doc "Changeset for setting or clearing the unsubscribe token."
  def unsubscribe_token_changeset(user, attrs) do
    cast(user, attrs, [:unsubscribe_token])
  end

  @doc "Changeset for updating notification_preferences (used by unsubscribe flow)."
  def notification_preferences_changeset(user, attrs) do
    user
    |> cast(attrs, [:notification_preferences])
    |> validate_notification_preferences()
  end

  @doc """
  Changeset for anonymizing a deleted user's personal data.

  Sets email to a non-identifiable placeholder, clears username, phone,
  avatar_url, and password_hash, and nullifies verified_at.
  Audit logs are preserved (they reference user_id, not PII).

  Requirements: 9.4, 9.5
  """
  def anonymize_changeset(user, attrs) do
    user
    |> cast(attrs, [:email, :username, :phone, :avatar_url, :password_hash, :verified_at])
    |> validate_required([:email, :username, :password_hash])
  end

  @valid_channel_keys MapSet.new(["email", "push", "sms"])
  @valid_type_keys MapSet.new(["account", "events", "marketing"])

  defp validate_notification_preferences(changeset) do
    case get_change(changeset, :notification_preferences) do
      nil ->
        changeset

      prefs when is_map(prefs) ->
        with :ok <- validate_channel_keys(prefs),
             :ok <- validate_types_sub_map(prefs) do
          changeset
        else
          {:error, message} ->
            add_error(changeset, :notification_preferences, message)
        end

      _ ->
        add_error(changeset, :notification_preferences, "must be a map")
    end
  end

  # Validates the top-level channel keys (email, push, sms) are booleans.
  # The "types" key is allowed but handled separately.
  defp validate_channel_keys(prefs) do
    channel_prefs = Map.drop(prefs, ["types"])
    keys = MapSet.new(Map.keys(channel_prefs))

    cond do
      not MapSet.subset?(keys, @valid_channel_keys) ->
        {:error, "must contain only email, push, sms boolean fields (and optional types map)"}

      not Enum.all?(Map.values(channel_prefs), &is_boolean/1) ->
        {:error, "channel preferences (email, push, sms) must be boolean values"}

      true ->
        :ok
    end
  end

  # Validates the optional "types" sub-map (account, events, marketing).
  defp validate_types_sub_map(%{"types" => types}) when is_map(types) do
    keys = MapSet.new(Map.keys(types))

    cond do
      not MapSet.subset?(keys, @valid_type_keys) ->
        {:error, "notification types must contain only account, events, marketing boolean fields"}

      not Enum.all?(Map.values(types), &is_boolean/1) ->
        {:error, "notification type preferences must be boolean values"}

      true ->
        :ok
    end
  end

  defp validate_types_sub_map(%{"types" => _}),
    do: {:error, "notification types must be a map"}

  defp validate_types_sub_map(_prefs), do: :ok
end
