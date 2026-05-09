defmodule ZenyWeb.Resolvers.ProfileResolver do
  @moduledoc """
  GraphQL resolvers for user profile queries and mutations.

  Requirements: 8.1, 8.2, 8.4, 35.2
  """

  alias Zeny.Accounts
  alias Zeny.Repo

  # ---------------------------------------------------------------------------
  # Queries
  # ---------------------------------------------------------------------------

  @doc "Returns the currently authenticated user with company roles."
  def current_user(_parent, _args, %{context: %{current_user: user}}) do
    {:ok, enrich_user(user)}
  end

  def current_user(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc """
  Returns a user by ID.

  SUPERADMIN and SUPPORT roles may look up any user.
  Regular users may only look up themselves.
  """
  def get_user(_parent, %{id: id}, %{context: %{current_user: current_user}}) do
    cond do
      current_user.global_role in ["SUPERADMIN", "SUPPORT"] ->
        case Accounts.get_user(id) do
          nil -> {:error, "not_found"}
          user -> {:ok, enrich_user(user)}
        end

      current_user.id == id ->
        {:ok, enrich_user(current_user)}

      true ->
        {:error, "unauthorized"}
    end
  end

  def get_user(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Returns a paginated list of all users. Requires SUPERADMIN or SUPPORT role."
  def list_users(_parent, args, _ctx) do
    opts = %{
      search: Map.get(args, :search),
      first: Map.get(args, :first, 20),
      after: Map.get(args, :after)
    }

    {users, has_next} = Accounts.list_users(opts)

    edges =
      Enum.map(users, fn u ->
        %{node: enrich_user(u), cursor: Base.encode64(u.id)}
      end)

    {:ok,
     %{
       edges: edges,
       page_info: %{
         has_next_page: has_next,
         end_cursor:
           List.last(edges)
           |> case do
             nil -> nil
             edge -> edge.cursor
           end
       }
     }}
  end

  # ---------------------------------------------------------------------------
  # Mutations
  # ---------------------------------------------------------------------------

  @doc "Lists all active sessions for the authenticated user."
  def list_sessions(_parent, _args, %{context: %{current_user: user}}) do
    {:ok, Accounts.list_user_sessions(user.id)}
  end

  def list_sessions(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Revokes a session by ID for the authenticated user."
  def revoke_session(_parent, %{session_id: session_id}, %{context: %{current_user: user}}) do
    case Accounts.revoke_session(session_id, user.id) do
      {:ok, _} -> {:ok, true}
      {:error, :not_found} -> {:error, "not_found"}
      {:error, reason} -> {:error, inspect(reason)}
    end
  end

  def revoke_session(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Uploads an avatar for the authenticated user."
  def upload_avatar(_parent, %{content: content, content_type: content_type}, %{
        context: %{current_user: user}
      }) do
    binary = Base.decode64!(content)

    case Accounts.upload_avatar(user, binary, content_type) do
      {:ok, updated_user} -> {:ok, enrich_user(updated_user)}
      {:error, :invalid_file_type} -> {:error, "invalid_file_type"}
      {:error, :file_too_large} -> {:error, "file_too_large"}
      {:error, :mime_mismatch} -> {:error, "mime_mismatch"}
      {:error, :executable_file} -> {:error, "executable_file_rejected"}
      {:error, :malware_detected} -> {:error, "malware_detected"}
      {:error, reason} -> {:error, inspect(reason)}
    end
  end

  def upload_avatar(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Updates the authenticated user's profile fields."
  def update_profile(_parent, %{input: input}, %{context: %{current_user: user}}) do
    input = normalize_profile_input(input)

    case Accounts.update_profile(user, input) do
      {:ok, updated_user} -> {:ok, enrich_user(updated_user)}
      {:error, %Ecto.Changeset{} = cs} -> {:error, format_changeset_errors(cs)}
    end
  end

  def update_profile(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc """
  Updates the authenticated user's notification preferences.

  Accepts a partial map — only the provided keys are updated; the rest are
  preserved via deep merge. Supports channel keys (email, push, sms) and
  the optional types sub-map (account, events, marketing).

  Requirements: 62.4
  """
  def update_notification_preferences(_parent, %{input: input}, %{context: %{current_user: user}}) do
    prefs = normalize_notification_input(input)

    case Accounts.update_notification_preferences(user, prefs) do
      {:ok, updated_user} -> {:ok, enrich_user(updated_user)}
      {:error, %Ecto.Changeset{} = cs} -> {:error, format_changeset_errors(cs)}
    end
  end

  def update_notification_preferences(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc "Initiates an email change — stores pending_email, requires verification."
  def request_email_change(_parent, %{new_email: new_email}, %{context: %{current_user: user}}) do
    case Accounts.request_email_change(user, new_email) do
      {:ok, _updated_user} -> {:ok, true}
      {:error, %Ecto.Changeset{} = cs} -> {:error, format_changeset_errors(cs)}
    end
  end

  def request_email_change(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc """
  Enqueues a GDPR data export for the authenticated user.

  Returns a success message. The export is generated asynchronously and the
  user will receive an email with a download link within 48 hours.

  Requirements: 9.1, 9.2
  """
  def export_data(_parent, _args, %{context: %{current_user: user}}) do
    case Accounts.request_data_export(user.id) do
      {:ok, :export_queued} ->
        {:ok,
         "Your data export has been queued. You will receive an email with a download link within 48 hours."}
    end
  end

  def export_data(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  @doc """
  Deletes the authenticated user's account after password confirmation.

  Anonymizes personal data, deletes sessions and refresh tokens, and sends
  a confirmation email. Returns `true` on success.

  Requirements: 9.3, 9.4, 9.5, 9.6, 9.7
  """
  def delete_account(_parent, %{password: password}, %{context: %{current_user: user}}) do
    case Accounts.delete_account(user, password) do
      {:ok, :account_deleted} -> {:ok, true}
      {:error, :invalid_password} -> {:error, "invalid_password"}
      {:error, :has_active_tickets} -> {:error, "has_active_tickets"}
      {:error, reason} -> {:error, inspect(reason)}
    end
  end

  def delete_account(_parent, _args, _ctx), do: {:error, "unauthenticated"}

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp enrich_user(user) do
    user = Repo.preload(user, user_company_roles: :company)

    company_roles =
      Enum.map(user.user_company_roles, fn ucr ->
        %{
          company_id: ucr.company_id,
          company: ucr.company,
          role: ucr.role,
          created_at: ucr.created_at
        }
      end)

    user
    |> Map.put(:verified, not is_nil(user.verified_at))
    |> Map.put(:company_roles, company_roles)
  end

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

  # Converts Absinthe atom-keyed input map to string-keyed map expected by the
  # Accounts context. Handles the nested "types" sub-map.
  defp normalize_notification_input(input) when is_map(input) do
    base =
      input
      |> Map.take([:email, :push, :sms])
      |> Enum.reduce(%{}, fn {k, v}, acc ->
        if v != nil, do: Map.put(acc, Atom.to_string(k), v), else: acc
      end)

    case Map.get(input, :types) do
      nil ->
        base

      types when is_map(types) ->
        string_types =
          types
          |> Enum.reduce(%{}, fn {k, v}, acc ->
            if v != nil, do: Map.put(acc, Atom.to_string(k), v), else: acc
          end)

        if map_size(string_types) > 0,
          do: Map.put(base, "types", string_types),
          else: base
    end
  end

  defp normalize_profile_input(input) when is_map(input) do
    case Map.get(input, :notification_preferences) do
      nil ->
        input

      prefs when is_map(prefs) ->
        Map.put(input, :notification_preferences, normalize_notification_input(prefs))
    end
  end
end
