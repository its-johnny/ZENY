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

  @doc """
  Returns the authenticated user's primary company (first by name).
  Includes the manager list via the :managers field resolver on the company type.

  Requirements: 35.2
  """
  def my_company(_parent, _args, %{context: %{current_user: user}}) do
    case Companies.list_user_companies(user.id) do
      [] -> {:ok, nil}
      [company | _] -> {:ok, company}
    end
  end

  def my_company(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Returns a paginated list of all companies. Requires SUPERADMIN or SUPPORT role."
  def list_companies(_parent, args, _ctx) do
    opts = %{
      search: Map.get(args, :search),
      first: Map.get(args, :first, 20),
      after: Map.get(args, :after)
    }

    {companies, has_next} = Companies.list_companies(opts)

    edges =
      Enum.map(companies, fn c ->
        %{node: c, cursor: Base.encode64(c.id)}
      end)

    {:ok,
     %{
       edges: edges,
       page_info: %{
         has_next_page: has_next,
         end_cursor: List.last(edges) |> case do
           nil -> nil
           edge -> edge.cursor
         end
       }
     }}
  end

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

      {:error, reason} ->
        {:error, format_upload_error(reason)}
    end
  end

  def upload_company_logo(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  defp format_upload_error(:unauthorized), do: "unauthorized"
  defp format_upload_error(:not_found), do: "not_found"
  defp format_upload_error(:invalid_file_type), do: "invalid_file_type"
  defp format_upload_error(:file_too_large), do: "file_too_large"
  defp format_upload_error(:mime_mismatch), do: "mime_mismatch"
  defp format_upload_error(:executable_file), do: "executable_file_rejected"
  defp format_upload_error(:malware_detected), do: "malware_detected"
  defp format_upload_error(reason), do: inspect(reason)

  @doc """
  Invites a user by email to join a company. Requires COMPANY_ADMIN role.

  Requirements: 11.1, 11.2
  """
  def invite_manager(_parent, %{input: input}, %{context: %{current_user: user}}) do
    role = input |> Map.get(:role, :manager) |> role_atom_to_string()

    case Companies.invite_manager(user, input.company_id, input.email, role) do
      {:ok, _} -> {:ok, true}
      {:error, :unauthorized} -> {:error, "unauthorized"}
      {:error, :not_found} -> {:error, "not_found"}
      {:error, %Ecto.Changeset{} = cs} -> {:error, format_changeset_errors(cs)}
      {:error, reason} -> {:error, inspect(reason)}
    end
  end

  def invite_manager(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc """
  Accepts a manager invitation using the plain-text token.

  Requirements: 11.3, 11.4, 11.5
  """
  def accept_invitation(_parent, %{token: token}, %{context: %{current_user: user}}) do
    case Companies.accept_invitation(user, token) do
      {:ok, %{role: role, invitation: invitation}} ->
        company = Companies.get_company(invitation.company_id)
        {:ok, %{company: company, role: role.role}}

      {:error, :invalid_token} ->
        {:error, "invalid_token"}

      {:error, :invitation_expired} ->
        {:error, "invitation_expired"}

      {:error, reason} ->
        {:error, inspect(reason)}
    end
  end

  def accept_invitation(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc """
  Removes a manager from a company. Requires COMPANY_ADMIN role.

  Requirements: 11.7
  """
  def remove_manager(_parent, %{company_id: company_id, user_id: target_user_id}, %{
        context: %{current_user: user}
      }) do
    case Companies.remove_manager(user, company_id, target_user_id) do
      {:ok, _} -> {:ok, true}
      {:error, :unauthorized} -> {:error, "unauthorized"}
      {:error, :not_found} -> {:error, "not_found"}
      {:error, reason} -> {:error, inspect(reason)}
    end
  end

  def remove_manager(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp role_atom_to_string(:company_admin), do: "COMPANY_ADMIN"
  defp role_atom_to_string(_), do: "MANAGER"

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
