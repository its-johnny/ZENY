defmodule ZenyWeb.Resolvers.CompanyResolver do
  @moduledoc """
  GraphQL resolvers for company queries and mutations.

  Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 35.2, 35.3
  """

  alias Zeny.Companies

  # ---------------------------------------------------------------------------
  # Queries
  # ---------------------------------------------------------------------------

  @doc "Returns a company by ID."
  def get_company(_parent, %{id: id}, _ctx) do
    case Companies.get_company(id) do
      nil -> {:error, "not_found"}
      company -> {:ok, company}
    end
  end

  @doc "Returns all companies the authenticated user belongs to."
  def my_companies(_parent, _args, %{context: %{current_user: user}}) do
    {:ok, Companies.list_user_companies(user.id)}
  end

  def my_companies(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  # ---------------------------------------------------------------------------
  # Mutations
  # ---------------------------------------------------------------------------

  @doc """
  Creates a new company and assigns the authenticated user as COMPANY_ADMIN.

  Requirements: 10.1, 10.2, 10.7
  """
  def create_company(_parent, %{input: input}, %{context: %{current_user: user}}) do
    case Companies.create_company(user.id, input) do
      {:ok, %{company: company, role: role}} ->
        {:ok, %{company: company, role: role.role}}

      {:error, %Ecto.Changeset{} = cs} ->
        {:error, format_changeset_errors(cs)}

      {:error, reason} ->
        {:error, inspect(reason)}
    end
  end

  def create_company(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc """
  Updates a company's profile fields. Requires COMPANY_ADMIN role.

  Requirements: 10.3, 10.4
  """
  def update_company(_parent, %{company_id: company_id, input: input}, %{
        context: %{current_user: user}
      }) do
    case Companies.update_company(user, company_id, input) do
      {:ok, company} ->
        {:ok, company}

      {:error, :unauthorized} ->
        {:error, "unauthorized"}

      {:error, :not_found} ->
        {:error, "not_found"}

      {:error, %Ecto.Changeset{} = cs} ->
        {:error, format_changeset_errors(cs)}
    end
  end

  def update_company(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc """
  Uploads a company logo. Requires COMPANY_ADMIN role.

  Requirements: 10.5, 10.6
  """
  def upload_company_logo(_parent, %{company_id: company_id, content: content, content_type: content_type}, %{
        context: %{current_user: user}
      }) do
    binary = Base.decode64!(content)

    case Companies.upload_logo(user, company_id, binary, content_type) do
      {:ok, company} ->
        {:ok, company}

      {:error, :unauthorized} ->
        {:error, "unauthorized"}

      {:error, :not_found} ->
        {:error, "not_found"}

      {:error, :invalid_file_type} ->
        {:error, "invalid_file_type"}

      {:error, :file_too_large} ->
        {:error, "file_too_large"}

      {:error, reason} ->
        {:error, inspect(reason)}
    end
  end

  def upload_company_logo(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp format_changeset_errors(%Ecto.Changeset{} = changeset) do
    Ecto.Changeset.traverse_errors(changeset, fn {msg, opts} ->
      Enum.reduce(opts, msg, fn {key, value}, acc ->
        String.replace(acc, "%{#{key}}", to_string(value))
      end)
    end)
    |> Enum.map_join("; ", fn {field, messages} ->
      "#{field}: #{Enum.join(messages, ", ")}"
    end)
  end
end
