defmodule Zeny.Auth.Tokens do
  @moduledoc "Token generation and validation for access and refresh tokens."

  import Ecto.Query

  alias Zeny.Accounts.User
  alias Zeny.Auth.Guardian
  alias Zeny.Auth.RefreshToken
  alias Zeny.Repo

  @access_ttl {15, :minutes}
  @refresh_ttl {7, :days}

  @doc "Generates an access token for the given user."
  def generate_access_token(%User{} = user) do
    Guardian.encode_and_sign(user, %{}, token_type: "access", ttl: @access_ttl)
  end

  @doc """
  Generates an access + refresh token pair for the given user.
  Stores the refresh token hash in the database with optional device info.
  Returns {:ok, %{access_token: ..., refresh_token: ...}} or {:error, reason}.
  """
  def generate_token_pair(%User{} = user, device_info \\ %{}) do
    with {:ok, access_token, _claims} <- generate_access_token(user),
         {:ok, refresh_token, refresh_claims} <-
           Guardian.encode_and_sign(user, %{}, token_type: "refresh", ttl: @refresh_ttl),
         {:ok, _record} <- store_refresh_token(user, refresh_token, refresh_claims, device_info) do
      {:ok, %{access_token: access_token, refresh_token: refresh_token}}
    end
  end

  @doc "Verifies an access token and returns {:ok, user, claims} or {:error, reason}."
  def verify_access_token(token) do
    with {:ok, resource, claims} <- Guardian.resource_from_token(token),
         "access" <- claims["typ"] do
      {:ok, resource, claims}
    else
      _ -> {:error, :invalid_token}
    end
  end

  @doc "Verifies a refresh token against stored hashes. Returns {:ok, record} or {:error, reason}."
  def verify_refresh_token(token) do
    with {:ok, claims} <- Guardian.decode_and_verify(token),
         "refresh" <- claims["typ"],
         user_id <- claims["sub"],
         record when not is_nil(record) <- find_valid_refresh_token(user_id, token) do
      {:ok, record}
    else
      nil -> {:error, :not_found}
      error -> error
    end
  end

  @doc "Revokes a refresh token by deleting its DB record."
  def revoke_refresh_token(%RefreshToken{} = token_record) do
    Repo.delete(token_record)
  end

  @doc "Revokes all refresh tokens for a user (e.g. on password reset)."
  def revoke_all_refresh_tokens(user_id) do
    Repo.delete_all(from rt in RefreshToken, where: rt.user_id == ^user_id)
    :ok
  end

  # Private

  defp store_refresh_token(%User{id: user_id}, token, claims, device_info) do
    expires_at =
      claims["exp"]
      |> DateTime.from_unix!()
      |> DateTime.truncate(:second)

    created_at = DateTime.utc_now() |> DateTime.truncate(:second)

    %RefreshToken{}
    |> RefreshToken.changeset(%{
      user_id: user_id,
      token_hash: hash_token(token),
      device_info: device_info,
      expires_at: expires_at,
      created_at: created_at
    })
    |> Repo.insert()
  end

  defp find_valid_refresh_token(user_id, token) do
    now = DateTime.utc_now()

    Repo.one(
      from rt in RefreshToken,
        where:
          rt.user_id == ^user_id and
            rt.token_hash == ^hash_token(token) and
            rt.expires_at > ^now
    )
  end

  defp hash_token(token) do
    :crypto.hash(:sha256, token) |> Base.encode16(case: :lower)
  end
end
