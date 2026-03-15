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
    field :notification_preferences, :map, default: %{"email" => true, "push" => true, "sms" => false}
    field :global_role, :string, default: "USER"
    field :verified_at, :utc_datetime
    field :locked_until, :utc_datetime
    field :failed_login_attempts, :integer, default: 0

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
end
