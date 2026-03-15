defmodule Zeny.Auth.Guardian do
  use Guardian, otp_app: :zeny

  @moduledoc "Guardian implementation for JWT authentication using RS256."

  alias Zeny.Accounts
  alias Zeny.Accounts.User

  @doc "Encodes the subject claim from a User struct."
  def subject_for_token(%User{id: id}, _claims), do: {:ok, id}
  def subject_for_token(_, _), do: {:error, :invalid_resource}

  @doc "Decodes the subject claim back into a User struct."
  def resource_from_claims(%{"sub" => id}) do
    case Accounts.get_user(id) do
      nil -> {:error, :not_found}
      user -> {:ok, user}
    end
  end

  def resource_from_claims(_), do: {:error, :invalid_claims}

  @doc "Builds extra claims added to every token."
  def build_claims(claims, %User{email: email, global_role: role}, _opts) do
    claims =
      claims
      |> Map.put("email", email)
      |> Map.put("role", role)

    {:ok, claims}
  end

  def build_claims(claims, _resource, _opts), do: {:ok, claims}
end
