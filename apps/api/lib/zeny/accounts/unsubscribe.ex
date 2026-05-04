defmodule Zeny.Accounts.Unsubscribe do
  @moduledoc """
  Handles email unsubscribe functionality.

  Provides token-based one-click unsubscribe that sets
  `notification_preferences["email"]` to `false` for the user.

  Requirements: 41.5, 41.6, 62.6
  """

  import Ecto.Query, warn: false

  alias Zeny.Accounts.User
  alias Zeny.Repo

  @token_bytes 32

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc """
  Generates and stores a secure unsubscribe token for the given user.

  If the user already has a token it is returned as-is (idempotent).
  Returns `{:ok, token_string}` or `{:error, changeset}`.
  """
  @spec generate_token(User.t()) :: {:ok, String.t()} | {:error, Ecto.Changeset.t()}
  def generate_token(%User{unsubscribe_token: existing} = _user)
      when is_binary(existing) and existing != "" do
    {:ok, existing}
  end

  def generate_token(%User{} = user) do
    token = :crypto.strong_rand_bytes(@token_bytes) |> Base.url_encode64(padding: false)

    user
    |> User.unsubscribe_token_changeset(%{unsubscribe_token: token})
    |> Repo.update()
    |> case do
      {:ok, updated_user} -> {:ok, updated_user.unsubscribe_token}
      {:error, changeset} -> {:error, changeset}
    end
  end

  @doc """
  Finds the user by their unsubscribe token and sets
  `notification_preferences["email"]` to `false`.

  Returns `{:ok, user}` or `{:error, :invalid_token}`.
  """
  @spec unsubscribe(String.t()) :: {:ok, User.t()} | {:error, :invalid_token}
  def unsubscribe(token) when is_binary(token) do
    case Repo.get_by(User, unsubscribe_token: token) do
      nil ->
        {:error, :invalid_token}

      user ->
        new_prefs = Map.put(user.notification_preferences || %{}, "email", false)

        user
        |> User.notification_preferences_changeset(%{notification_preferences: new_prefs})
        |> Repo.update()
    end
  end

  def unsubscribe(_), do: {:error, :invalid_token}

  @doc """
  Builds the unsubscribe URL for the given user.

  Generates a token if the user doesn't have one yet.
  Returns `{:ok, url}` or `{:error, reason}`.
  """
  @spec unsubscribe_url(User.t()) :: {:ok, String.t()} | {:error, term()}
  def unsubscribe_url(%User{} = user) do
    with {:ok, token} <- generate_token(user) do
      base = Application.get_env(:zeny, :api_url, "https://api.zeny.es")
      {:ok, "#{base}/unsubscribe?token=#{token}"}
    end
  end
end
