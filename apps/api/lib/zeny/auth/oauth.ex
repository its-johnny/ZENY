defmodule Zeny.Auth.OAuth do
  @moduledoc """
  Handles OAuth2 authentication flows for Google and Apple Sign-In.

  Responsible for creating or linking user accounts from OAuth provider data,
  then issuing ZENY access and refresh token pairs.
  """

  import Ecto.Query

  alias Zeny.Accounts
  alias Zeny.Accounts.User
  alias Zeny.Auth.OAuthIdentity
  alias Zeny.Auth.Tokens
  alias Zeny.Repo

  @doc """
  Authenticates or registers a user from an Ueberauth auth struct.

  - If an OAuth identity already exists for this provider + uid, returns the linked user.
  - If a user with the same email exists, links the OAuth identity to that account.
  - Otherwise, creates a new user account and links the identity.

  Returns `{:ok, %{access_token: ..., refresh_token: ...}, user}` or `{:error, reason}`.
  """
  def authenticate(%Ueberauth.Auth{} = auth, device_info \\ %{}) do
    with {:ok, profile} <- extract_profile(auth),
         {:ok, user} <- find_or_create_user(auth.provider, profile) do
      case Tokens.generate_token_pair(user, device_info) do
        {:ok, tokens} -> {:ok, tokens, user}
        {:error, reason} -> {:error, reason}
      end
    end
  end

  # ---------------------------------------------------------------------------
  # Private
  # ---------------------------------------------------------------------------

  defp extract_profile(%Ueberauth.Auth{provider: :google, info: info, uid: uid}) do
    {:ok,
     %{
       provider: "google",
       uid: to_string(uid),
       email: info.email,
       name: info.name,
       avatar_url: info.image
     }}
  end

  defp extract_profile(%Ueberauth.Auth{provider: :apple, info: info, uid: uid}) do
    {:ok,
     %{
       provider: "apple",
       uid: to_string(uid),
       email: info.email,
       name: info.name,
       avatar_url: nil
     }}
  end

  defp extract_profile(_), do: {:error, :unsupported_provider}

  defp find_or_create_user(provider, %{uid: uid, email: email} = profile) do
    case find_by_oauth_identity(provider, uid) do
      %User{} = user ->
        {:ok, user}

      nil ->
        case Accounts.get_user_by_email(email) do
          %User{} = existing_user ->
            link_oauth_identity(existing_user, profile)
            {:ok, existing_user}

          nil ->
            create_oauth_user(profile)
        end
    end
  end

  defp find_by_oauth_identity(provider, uid) do
    provider_str = to_string(provider)

    Repo.one(
      from oi in OAuthIdentity,
        join: u in User,
        on: u.id == oi.user_id,
        where: oi.provider == ^provider_str and oi.uid == ^uid,
        select: u
    )
  end

  defp create_oauth_user(%{email: email, name: name, avatar_url: avatar_url} = profile) do
    username = generate_username(email, name)

    attrs = %{
      email: email,
      username: username,
      # OAuth users get a random secure password — they authenticate via OAuth only
      password: generate_random_password(),
      avatar_url: avatar_url,
      verified_at: DateTime.utc_now() |> DateTime.truncate(:second)
    }

    Repo.transaction(fn ->
      case %User{} |> User.oauth_registration_changeset(attrs) |> Repo.insert() do
        {:ok, user} ->
          link_oauth_identity(user, profile)
          user

        {:error, changeset} ->
          Repo.rollback(changeset)
      end
    end)
  end

  defp link_oauth_identity(%User{id: user_id}, %{provider: provider, uid: uid}) do
    %OAuthIdentity{}
    |> OAuthIdentity.changeset(%{user_id: user_id, provider: provider, uid: uid})
    |> Repo.insert(on_conflict: :nothing)
  end

  defp generate_username(email, name) do
    base =
      cond do
        is_binary(name) and String.length(name) >= 3 ->
          name
          |> String.downcase()
          |> String.replace(~r/[^a-z0-9]/, "_")
          |> String.slice(0, 20)

        true ->
          email
          |> String.split("@")
          |> List.first()
          |> String.downcase()
          |> String.replace(~r/[^a-z0-9]/, "_")
          |> String.slice(0, 20)
      end

    suffix = :crypto.strong_rand_bytes(3) |> Base.encode16(case: :lower)
    "#{base}_#{suffix}"
  end

  defp generate_random_password do
    :crypto.strong_rand_bytes(32) |> Base.url_encode64()
  end
end
