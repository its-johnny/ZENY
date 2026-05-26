defmodule Zeny.Companies do
  @moduledoc """
  Context module for company management operations.

  Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 11.1, 11.2, 11.3, 11.4, 11.5, 11.7
  """

  import Ecto.Query

  alias Ecto.Multi
  alias Zeny.Accounts.UserCompanyRole
  alias Zeny.Audit
  alias Zeny.Authorization
  alias Zeny.Companies.Company
  alias Zeny.Companies.Invitation
  alias Zeny.Repo
  alias Zeny.Workers.ProcessImage
  alias Zeny.Workers.SendInvitationEmail

  # ---------------------------------------------------------------------------
  # Dataloader
  # ---------------------------------------------------------------------------

  @doc """
  Returns a Dataloader source for batching company-related queries.

  Supports the `:managers` batch key which loads all UserCompanyRole records
  (with `:user` preloaded) for a given company_id.
  """
  def data do
    Dataloader.Ecto.new(Repo,
      query: &dataloader_query/2
    )
  end

  defp dataloader_query(UserCompanyRole, _args) do
    from r in UserCompanyRole,
      preload: [:user],
      order_by: [asc: r.created_at]
  end

  defp dataloader_query(queryable, _args), do: queryable

  # ---------------------------------------------------------------------------
  # Queries
  # ---------------------------------------------------------------------------

  @doc "Gets a company by ID. Returns nil if not found."
  def get_company(id), do: Repo.get(Company, id)

  @doc "Lists all companies a user belongs to (via user_company_roles)."
  def list_user_companies(user_id) do
    Repo.all(
      from c in Company,
        join: r in UserCompanyRole,
        on: r.company_id == c.id,
        where: r.user_id == ^user_id,
        order_by: [asc: c.name]
    )
  end

  @doc """
  Lists all companies with optional search and cursor-based pagination.

  Options:
    - `:search` — filter by company name (case-insensitive)
    - `:first` — number of results (default 20, max 100)
    - `:after` — opaque cursor (base64-encoded ID) for pagination

  Returns `{companies, has_next_page}`.
  """
  @spec list_companies(map()) :: {[Company.t()], boolean()}
  def list_companies(opts \\ %{}) do
    limit = min(Map.get(opts, :first, 20), 100)
    after_cursor = Map.get(opts, :after)
    search = Map.get(opts, :search)

    after_id =
      case after_cursor do
        nil ->
          nil

        cursor ->
          # Tolerate malformed cursors instead of crashing the request with 500.
          case Base.decode64(cursor) do
            {:ok, decoded} -> decoded
            :error -> nil
          end
      end

    query =
      from c in Company,
        order_by: [asc: c.id]

    query =
      if search do
        term = "%#{search}%"
        where(query, [c], ilike(c.name, ^term))
      else
        query
      end

    query =
      if after_id do
        where(query, [c], c.id > ^after_id)
      else
        query
      end

    results = query |> limit(^(limit + 1)) |> Repo.all()
    has_next = length(results) > limit
    {Enum.take(results, limit), has_next}
  end

  # ---------------------------------------------------------------------------
  # Company creation
  # ---------------------------------------------------------------------------

  @doc """
  Creates a new company and assigns the creator as COMPANY_ADMIN.

  Uses `Ecto.Multi` to atomically insert the company and the role assignment.

  Returns `{:ok, %{company: company, role: role}}` or `{:error, reason}`.

  Requirements: 10.1, 10.2, 10.7
  """
  def create_company(creator_id, attrs) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)

    Multi.new()
    |> Multi.insert(:company, Company.creation_changeset(%Company{}, attrs))
    |> Multi.insert(:role, fn %{company: company} ->
      UserCompanyRole.changeset(%UserCompanyRole{}, %{
        user_id: creator_id,
        company_id: company.id,
        role: "COMPANY_ADMIN",
        created_at: now
      })
    end)
    |> Repo.transaction()
    |> case do
      {:ok, %{company: company, role: role}} ->
        Audit.log(creator_id, "company_created", "company", company.id, %{
          company_name: company.name
        })

        {:ok, %{company: company, role: role}}

      {:error, _op, reason, _changes} ->
        {:error, reason}
    end
  end

  # ---------------------------------------------------------------------------
  # Company updates
  # ---------------------------------------------------------------------------

  @doc """
  Updates a company's profile fields.

  Verifies the requesting user has at least COMPANY_ADMIN role for the company.

  Returns `{:ok, company}`, `{:error, :unauthorized}`, or `{:error, changeset}`.

  Requirements: 10.3, 10.4
  """
  def update_company(user, company_id, attrs) do
    case get_company(company_id) do
      nil -> {:error, :not_found}
      company -> do_update_company(user, company, company_id, attrs)
    end
  end

  defp do_update_company(user, company, company_id, attrs) do
    if Authorization.has_permission?(user, company_id, "COMPANY_ADMIN") do
      case company |> Company.update_changeset(attrs) |> Repo.update() do
        {:ok, _updated} = result ->
          Audit.log(user.id, "company_updated", "company", company_id)
          result

        error ->
          error
      end
    else
      {:error, :unauthorized}
    end
  end

  # ---------------------------------------------------------------------------
  # Logo upload
  # ---------------------------------------------------------------------------

  @doc """
  Uploads a company logo.

  Validates file type (JPEG, PNG, WebP, SVG) and size (max 10 MB), uploads to
  S3, deletes the old logo if one exists, and updates the company's `logo_url`.

  Verifies the requesting user has at least COMPANY_ADMIN role.

  Returns `{:ok, company}`, `{:error, :unauthorized}`, or `{:error, reason}`.

  Requirements: 10.5, 10.6
  """
  def upload_logo(user, company_id, binary, content_type) do
    if Authorization.has_permission?(user, company_id, "COMPANY_ADMIN") do
      case get_company(company_id) do
        nil -> {:error, :not_found}
        company -> do_upload_logo(company, company_id, binary, content_type)
      end
    else
      {:error, :unauthorized}
    end
  end

  defp do_upload_logo(company, company_id, binary, content_type) do
    old_key = Zeny.Storage.key_from_url(company.logo_url)
    key = "logos/#{company_id}/#{Ecto.UUID.generate()}"

    with :ok <- Zeny.Storage.validate_logo_type(content_type),
         :ok <- Zeny.Storage.validate_logo_size(binary),
         :ok <- Zeny.Storage.validate_file_security(binary, content_type),
         {:ok, url} <- Zeny.Storage.upload(key, binary, content_type) do
      if old_key, do: Zeny.Storage.delete(old_key)

      %{"resource_type" => "company_logo", "company_id" => company_id, "source_key" => key}
      |> ProcessImage.new()
      |> Oban.insert()

      company
      |> Company.logo_changeset(%{logo_url: url})
      |> Repo.update()
    end
  end

  # ---------------------------------------------------------------------------
  # Role management helpers
  # ---------------------------------------------------------------------------

  @doc "Returns the user's role for a given company, or nil if they have none."
  def get_user_role(user_id, company_id) do
    Authorization.get_company_role(user_id, company_id)
  end

  @doc """
  Assigns a role to a user for a company.

  Returns `{:ok, role}` or `{:error, changeset}`.
  """
  def assign_role(user_id, company_id, role) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)

    %UserCompanyRole{}
    |> UserCompanyRole.changeset(%{
      user_id: user_id,
      company_id: company_id,
      role: role,
      created_at: now
    })
    |> Repo.insert()
  end

  @doc """
  Removes a user's role from a company.

  Returns `{:ok, role}` or `{:error, :not_found}`.
  """
  def remove_role(user_id, company_id) do
    case Repo.get_by(UserCompanyRole, user_id: user_id, company_id: company_id) do
      nil -> {:error, :not_found}
      role -> Repo.delete(role)
    end
  end

  # ---------------------------------------------------------------------------
  # Manager invitation system
  # ---------------------------------------------------------------------------

  @doc """
  Invites a user by email to join a company with the given role.

  Requires the requesting user to have at least COMPANY_ADMIN role for the
  company. Generates a cryptographically secure token, stores its bcrypt hash,
  and enqueues an invitation email via Oban.

  Returns `{:ok, %{invitation: invitation, token: plain_token}}`,
  `{:error, :unauthorized}`, `{:error, :not_found}`, or `{:error, changeset}`.

  Requirements: 11.1, 11.2
  """
  def invite_manager(requester, company_id, email, role \\ "MANAGER") do
    case get_company(company_id) do
      nil -> {:error, :not_found}
      company -> do_invite_manager(requester, company, company_id, email, role)
    end
  end

  defp do_invite_manager(requester, company, company_id, email, role) do
    if Authorization.has_permission?(requester, company_id, "COMPANY_ADMIN") do
      plain_token = generate_secure_token()
      token_hash = Bcrypt.hash_pwd_salt(plain_token, log_rounds: 12)
      now = DateTime.utc_now() |> DateTime.truncate(:second)
      expires_at = DateTime.add(now, 7 * 24 * 60 * 60, :second)

      attrs = %{
        company_id: company_id,
        email: email,
        role: role,
        token_hash: token_hash,
        invited_by_id: requester.id,
        expires_at: expires_at,
        created_at: now
      }

      case %Invitation{} |> Invitation.creation_changeset(attrs) |> Repo.insert() do
        {:ok, invitation} ->
          enqueue_invitation_email(email, plain_token, company.name, role)
          {:ok, %{invitation: invitation, token: plain_token}}

        {:error, changeset} ->
          {:error, changeset}
      end
    else
      {:error, :unauthorized}
    end
  end

  @doc """
  Accepts an invitation using the plain-text token.

  Verifies the token is valid and not expired, creates a user_company_role
  record for the user, and marks the invitation as accepted.

  Handles both existing users and new registrations — the caller is responsible
  for ensuring the user exists before calling this function.

  Returns `{:ok, %{role: role, invitation: invitation}}`,
  `{:error, :invalid_token}`, or `{:error, :invitation_expired}`.

  Requirements: 11.3, 11.4, 11.5
  """
  def accept_invitation(user, plain_token) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)

    with {:ok, invitation} <- find_valid_invitation(plain_token, now),
         {:ok, result} <- create_role_and_accept(user, invitation, now) do
      {:ok, result}
    end
  end

  @doc """
  Removes a manager from a company.

  Requires the requesting user to have COMPANY_ADMIN role for the company.
  Deletes the user_company_role record for the target user and company only —
  the target user's roles in other companies are unaffected.

  Returns `{:ok, role}`, `{:error, :unauthorized}`, or `{:error, :not_found}`.

  Requirements: 11.7
  """
  def remove_manager(requester, company_id, target_user_id) do
    if Authorization.has_permission?(requester, company_id, "COMPANY_ADMIN") do
      case Repo.get_by(UserCompanyRole, user_id: target_user_id, company_id: company_id) do
        nil -> {:error, :not_found}
        role -> do_remove_manager(requester, role, target_user_id, company_id)
      end
    else
      {:error, :unauthorized}
    end
  end

  defp do_remove_manager(requester, role, target_user_id, company_id) do
    case Repo.delete(role) do
      {:ok, _} = result ->
        Audit.log(requester.id, "manager_removed", "user_company_role", role.id, %{
          target_user_id: target_user_id,
          company_id: company_id
        })

        result

      error ->
        error
    end
  end

  @doc """
  Lists all managers (user_company_roles) for a company, preloading the user.

  Returns a list of `%UserCompanyRole{}` structs with `:user` preloaded.
  """
  @spec list_company_managers(binary()) :: [UserCompanyRole.t()]
  def list_company_managers(company_id) do
    Repo.all(
      from r in UserCompanyRole,
        where: r.company_id == ^company_id,
        preload: [:user],
        order_by: [asc: r.created_at]
    )
  end

  @doc "Returns an invitation by ID, or nil if not found."
  def get_invitation(id), do: Repo.get(Invitation, id)

  @doc "Lists all pending (not yet accepted, not expired) invitations for a company."
  def list_pending_invitations(company_id) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)

    Repo.all(
      from i in Invitation,
        where:
          i.company_id == ^company_id and
            is_nil(i.accepted_at) and
            i.expires_at > ^now,
        order_by: [desc: i.created_at]
    )
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp generate_secure_token do
    :crypto.strong_rand_bytes(32) |> Base.url_encode64(padding: false)
  end

  defp enqueue_invitation_email(email, token, company_name, role) do
    %{
      "email" => email,
      "invitation_token" => token,
      "company_name" => company_name,
      "role" => role
    }
    |> SendInvitationEmail.new()
    |> Oban.insert!()
  end

  defp find_valid_invitation(plain_token, now) do
    # Load all non-accepted, non-expired invitations and verify the bcrypt hash.
    # We cannot query by hash directly since bcrypt is non-deterministic.
    candidates =
      Repo.all(
        from i in Invitation,
          where: is_nil(i.accepted_at) and i.expires_at > ^now
      )

    case Enum.find(candidates, fn inv -> Bcrypt.verify_pass(plain_token, inv.token_hash) end) do
      nil -> {:error, :invalid_token}
      invitation -> {:ok, invitation}
    end
  end

  defp create_role_and_accept(user, invitation, now) do
    Multi.new()
    |> Multi.insert(
      :role,
      UserCompanyRole.changeset(%UserCompanyRole{}, %{
        user_id: user.id,
        company_id: invitation.company_id,
        role: invitation.role,
        created_at: now
      }),
      on_conflict: :nothing
    )
    |> Multi.update(
      :invitation,
      Invitation.accept_changeset(invitation, %{accepted_at: now})
    )
    |> Repo.transaction()
    |> case do
      {:ok, %{role: role, invitation: inv}} ->
        Audit.log(user.id, "role_assigned", "user_company_role", role.id, %{
          company_id: invitation.company_id,
          role: invitation.role
        })

        {:ok, %{role: role, invitation: inv}}

      {:error, _op, reason, _changes} ->
        {:error, reason}
    end
  end
end
