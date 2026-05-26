defmodule Zeny.Accounts do
  @moduledoc "Context module for user account operations."

  import Ecto.Query

  alias Ecto.Multi
  alias Zeny.Accounts.Session
  alias Zeny.Accounts.User
  alias Zeny.Audit
  alias Zeny.Auth.PasswordReset
  alias Zeny.Auth.PhoneVerification
  alias Zeny.Auth.RefreshToken
  alias Zeny.Auth.Tokens
  alias Zeny.Auth.TwoFactor
  alias Zeny.Repo
  alias Zeny.Workers.DataExportWorker
  alias Zeny.Workers.ProcessImage
  alias Zeny.Workers.SendAccountDeletionEmail

  @max_failed_attempts 5
  @lockout_minutes 15

  @doc "Registers a new user with the given attributes."
  def register_user(attrs) do
    case %User{} |> User.registration_changeset(attrs) |> Repo.insert() do
      {:ok, user} = result ->
        Audit.log(user.id, "user_registered", "user", user.id)
        result

      error ->
        error
    end
  end

  @doc "Gets a user by ID. Returns nil if not found."
  def get_user(id), do: Repo.get(User, id)

  @doc "Gets a user by email. Returns nil if not found."
  def get_user_by_email(email), do: Repo.get_by(User, email: email)

  @doc """
  Lists users with optional search and cursor-based pagination.

  Options:
    - `:search` — filter by email or username (case-insensitive)
    - `:first` — number of results (default 20, max 100)
    - `:after` — opaque cursor (base64-encoded ID) for pagination

  Returns `{users, has_next_page}`.
  """
  @spec list_users(map()) :: {[User.t()], boolean()}
  def list_users(opts \\ %{}) do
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
      from u in User,
        order_by: [asc: u.id]

    query =
      if search do
        term = "%#{search}%"
        where(query, [u], ilike(u.email, ^term) or ilike(u.username, ^term))
      else
        query
      end

    query =
      if after_id do
        where(query, [u], u.id > ^after_id)
      else
        query
      end

    # Fetch one extra to determine has_next_page
    results = query |> limit(^(limit + 1)) |> Repo.all()
    has_next = length(results) > limit
    {Enum.take(results, limit), has_next}
  end

  @doc """
  Authenticates a user by email and password.

  Returns:
  - `{:ok, user}` — credentials valid, no 2FA required
  - `{:ok, :two_factor_required, user}` — credentials valid, TOTP code required next
  - `{:error, :account_locked}` — account is locked
  - `{:error, :invalid_credentials}` — wrong email or password (never reveals which)
  """
  def authenticate_user(email, password) do
    user = get_user_by_email(email)
    do_authenticate(user, password)
  end

  defp do_authenticate(nil, _password) do
    # Run bcrypt to prevent timing attacks even when user doesn't exist
    Bcrypt.no_user_verify()
    {:error, :invalid_credentials}
  end

  defp do_authenticate(%User{} = user, password) do
    cond do
      account_locked?(user) ->
        {:error, :account_locked}

      Bcrypt.verify_pass(password, user.password_hash) ->
        authenticated_user = reset_failed_attempts(user)

        if TwoFactor.enabled?(authenticated_user) do
          {:ok, :two_factor_required, authenticated_user}
        else
          Audit.log(authenticated_user.id, "user_logged_in", "user", authenticated_user.id)
          {:ok, authenticated_user}
        end

      true ->
        increment_failed_attempts(user)
        {:error, :invalid_credentials}
    end
  end

  @doc "Returns true if the user account is currently locked."
  def account_locked?(%User{locked_until: nil}), do: false

  def account_locked?(%User{locked_until: locked_until}) do
    DateTime.compare(locked_until, DateTime.utc_now()) == :gt
  end

  @doc "Creates a session record for the given user with optional device info."
  def create_session(user_id, device_info \\ %{}) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)

    %Session{}
    |> Session.changeset(%{
      user_id: user_id,
      device_type: Map.get(device_info, :device_type),
      device_name: Map.get(device_info, :device_name),
      ip_address: Map.get(device_info, :ip_address),
      user_agent: Map.get(device_info, :user_agent),
      last_active_at: now,
      created_at: now
    })
    |> Repo.insert()
  end

  @doc "Lists active sessions for a user."
  def list_sessions(user_id) do
    Repo.all(from s in Session, where: s.user_id == ^user_id, order_by: [desc: s.last_active_at])
  end

  @doc "Deletes a session by ID for the given user."
  def delete_session(session_id, user_id) do
    case Repo.get_by(Session, id: session_id, user_id: user_id) do
      nil -> {:error, :not_found}
      session -> Repo.delete(session)
    end
  end

  @doc """
  Updates `last_active_at` for a specific session by its ID.

  Returns `{:ok, session}` or `{:error, :not_found}`.
  """
  def update_session_activity(session_id) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)

    case Repo.get(Session, session_id) do
      nil ->
        {:error, :not_found}

      session ->
        session
        |> Session.changeset(%{last_active_at: now})
        |> Repo.update()
    end
  end

  @doc "Lists active sessions for a user, ordered by most recently active first."
  def list_user_sessions(user_id) do
    Repo.all(from s in Session, where: s.user_id == ^user_id, order_by: [desc: s.last_active_at])
  end

  @doc """
  Revokes a session and invalidates all refresh tokens associated with the same
  device (matched by `device_info` stored on the refresh token).

  Uses `Ecto.Multi` for atomicity. Returns `{:ok, %{session: session}}` or
  `{:error, :not_found}` if the session does not belong to the user.
  """
  def revoke_session(session_id, user_id) do
    case Repo.get_by(Session, id: session_id, user_id: user_id) do
      nil ->
        {:error, :not_found}

      session ->
        device_info = build_device_info(session)

        Multi.new()
        |> Multi.delete(:session, session)
        |> Multi.delete_all(:refresh_tokens, matching_refresh_tokens(user_id, device_info))
        |> Repo.transaction()
        |> case do
          {:ok, result} ->
            Audit.log(user_id, "session_revoked", "session", session_id)
            {:ok, result}

          {:error, _op, reason, _changes} ->
            {:error, reason}
        end
    end
  end

  @doc """
  Refreshes an access/refresh token pair given a valid refresh token.

  Verifies the token exists in the database and is not expired, issues a new
  token pair, invalidates the old refresh token, and updates `last_active_at`
  on the associated session (matched by user_id).

  Returns `{:ok, %{access_token: ..., refresh_token: ...}}` or
  `{:error, :invalid_token}`.
  """
  def refresh_tokens(refresh_token, device_info \\ %{}) do
    with {:ok, token_record} <- Tokens.verify_refresh_token(refresh_token),
         user when not is_nil(user) <- get_user(token_record.user_id),
         {:ok, _} <- Tokens.revoke_refresh_token(token_record),
         {:ok, tokens} <- Tokens.generate_token_pair(user, device_info) do
      touch_latest_session(user.id)
      {:ok, tokens}
    else
      {:error, _} -> {:error, :invalid_token}
      nil -> {:error, :invalid_token}
    end
  end

  @doc "Updates last_active_at on the most recently active session for a user."
  def touch_latest_session(user_id) do
    now = DateTime.utc_now() |> DateTime.truncate(:second)

    from(s in Session,
      where: s.user_id == ^user_id,
      order_by: [desc: s.last_active_at],
      limit: 1
    )
    |> Repo.one()
    |> case do
      nil -> :ok
      session -> session |> Session.changeset(%{last_active_at: now}) |> Repo.update()
    end
  end

  # Private helpers

  defp increment_failed_attempts(%User{failed_login_attempts: attempts} = user) do
    new_attempts = attempts + 1

    updates =
      if new_attempts >= @max_failed_attempts do
        locked_until =
          DateTime.utc_now()
          |> DateTime.add(@lockout_minutes * 60, :second)
          |> DateTime.truncate(:second)

        %{failed_login_attempts: new_attempts, locked_until: locked_until}
      else
        %{failed_login_attempts: new_attempts}
      end

    user
    |> User.lockout_changeset(updates)
    |> Repo.update!()
  end

  defp reset_failed_attempts(%User{failed_login_attempts: 0, locked_until: nil} = user), do: user

  defp reset_failed_attempts(%User{} = user) do
    user
    |> User.lockout_changeset(%{failed_login_attempts: 0, locked_until: nil})
    |> Repo.update!()
  end

  defp build_device_info(%Session{} = session) do
    %{}
    |> maybe_put("device_type", session.device_type)
    |> maybe_put("device_name", session.device_name)
    |> maybe_put("ip_address", session.ip_address)
    |> maybe_put("user_agent", session.user_agent)
  end

  defp maybe_put(map, _key, nil), do: map
  defp maybe_put(map, key, value), do: Map.put(map, key, value)

  defp matching_refresh_tokens(user_id, device_info) when map_size(device_info) == 0 do
    from rt in RefreshToken, where: rt.user_id == ^user_id
  end

  defp matching_refresh_tokens(user_id, device_info) do
    # APPROVED_RAW_SQL: Ecto fragment with positional `?` placeholders and `^`
    # pin operators — fully parameterized. Required for the JSONB containment
    # operator (@>) which has no native Ecto DSL equivalent.
    # Approved exception SQL-EX-002 (see SECURITY_SQL_AUDIT.md).
    from rt in RefreshToken,
      where: rt.user_id == ^user_id and fragment("?::jsonb @> ?::jsonb", rt.device_info, ^device_info)
  end

  # ---------------------------------------------------------------------------
  # Avatar upload
  # ---------------------------------------------------------------------------

  @doc """
  Uploads an avatar for the given user.

  Validates file type (JPEG, PNG, WebP) and size (max 5 MB), uploads to S3,
  deletes the old avatar if one exists, and updates the user's `avatar_url`.

  Returns `{:ok, user}` or `{:error, reason}`.

  Requirements: 8.3, 42.1, 42.2, 42.3, 42.7
  """
  def upload_avatar(%User{} = user, binary, content_type) do
    with :ok <- Zeny.Storage.validate_avatar_type(content_type),
         :ok <- Zeny.Storage.validate_avatar_size(binary),
         :ok <- Zeny.Storage.validate_file_security(binary, content_type) do
      do_upload_avatar(user, binary, content_type)
    end
  end

  defp do_upload_avatar(%User{} = user, binary, content_type) do
    old_key = Zeny.Storage.key_from_url(user.avatar_url)
    key = "avatars/#{user.id}/#{Ecto.UUID.generate()}"

    with {:ok, url} <- Zeny.Storage.upload(key, binary, content_type) do
      if old_key, do: Zeny.Storage.delete(old_key)

      %{"user_id" => user.id, "source_key" => key}
      |> ProcessImage.new()
      |> Oban.insert()

      user
      |> User.avatar_changeset(%{avatar_url: url})
      |> Repo.update()
    end
  end

  # ---------------------------------------------------------------------------
  # Profile management
  # ---------------------------------------------------------------------------

  @doc """
  Updates a user's profile fields: username, language, theme, notification_preferences.

  Email changes are not handled here — use `request_email_change/2` instead.
  Returns `{:ok, user}` or `{:error, changeset}`.
  """
  def update_profile(%User{} = user, attrs) do
    user
    |> User.profile_changeset(attrs)
    |> Repo.update()
  end

  @doc """
  Updates a user's notification preferences.

  Accepts a map with any combination of channel keys (email, push, sms) and
  an optional "types" sub-map (account, events, marketing). Performs a deep
  merge so callers can update individual keys without resetting the rest.

  Returns `{:ok, user}` or `{:error, changeset}`.

  Requirements: 62.1, 62.2, 62.3, 62.4
  """
  @spec update_notification_preferences(User.t(), map()) ::
          {:ok, User.t()} | {:error, Ecto.Changeset.t()}
  def update_notification_preferences(%User{} = user, prefs) when is_map(prefs) do
    merged = deep_merge_preferences(user.notification_preferences || %{}, prefs)

    user
    |> User.notification_preferences_changeset(%{notification_preferences: merged})
    |> Repo.update()
  end

  # Deep-merges the "types" sub-map while shallow-merging top-level channel keys.
  defp deep_merge_preferences(existing, updates) do
    existing_types = Map.get(existing, "types", %{})
    update_types = Map.get(updates, "types")

    merged_types =
      case update_types do
        nil -> existing_types
        types when is_map(types) -> Map.merge(existing_types, types)
        # Non-map value — pass through as-is so changeset validation catches it
        other -> other
      end

    base = Map.merge(existing, Map.drop(updates, ["types"]))

    if merged_types == existing_types and is_nil(update_types) do
      base
    else
      Map.put(base, "types", merged_types)
    end
  end

  @doc """
  Initiates an email change by storing the new address in `pending_email`.

  The change is not applied until the user verifies the new address.
  Returns `{:ok, user}` or `{:error, changeset}`.
  """
  def request_email_change(%User{} = user, new_email) do
    user
    |> User.email_change_changeset(%{pending_email: new_email})
    |> Repo.update()
  end

  # ---------------------------------------------------------------------------
  # Password reset (delegates to Zeny.Auth.PasswordReset)
  # ---------------------------------------------------------------------------

  @doc """
  Requests a password reset email for the given email address.

  Rate-limited to 3 requests per hour per email. Always returns `:ok` for
  unknown emails to prevent enumeration.

  Returns `:ok` or `{:error, :rate_limited}`.
  """
  defdelegate request_password_reset(email), to: PasswordReset, as: :request_reset

  @doc """
  Confirms a password reset with the given plain-text token and new password.

  Returns `{:ok, user}` or `{:error, reason}`.
  """
  defdelegate confirm_password_reset(token, new_password), to: PasswordReset, as: :confirm_reset

  # ---------------------------------------------------------------------------
  # Phone verification (delegates to Zeny.Auth.PhoneVerification)
  # ---------------------------------------------------------------------------

  @doc """
  Requests a phone verification OTP for the given phone number.

  Rate-limited to 3 requests per 5 minutes per phone.

  Returns `:ok` or `{:error, :rate_limited}`.
  """
  defdelegate request_phone_verification(phone), to: PhoneVerification, as: :request_verification

  @doc """
  Confirms a phone verification OTP for the given user.

  Returns `{:ok, user}` or `{:error, reason}`.
  """
  defdelegate confirm_phone_verification(user, code), to: PhoneVerification, as: :confirm_verification

  # ---------------------------------------------------------------------------
  # Two-Factor Authentication (delegates to Zeny.Auth.TwoFactor)
  # ---------------------------------------------------------------------------

  @doc """
  Initiates 2FA setup for the given user.

  Returns `{:ok, %{secret: ..., qr_code: ..., backup_codes: [...]}}` or `{:error, reason}`.
  """
  defdelegate setup_two_factor(user), to: TwoFactor, as: :setup

  @doc """
  Verifies a TOTP code to confirm 2FA setup and enables 2FA.

  Returns `{:ok, user}` or `{:error, reason}`.
  """
  defdelegate verify_and_enable_two_factor(user, totp_code), to: TwoFactor, as: :verify_and_enable

  @doc """
  Verifies a TOTP code or backup code during login.

  Returns `:ok` or `{:error, reason}`.
  """
  defdelegate verify_two_factor_code(user, code), to: TwoFactor, as: :verify_code

  @doc """
  Disables 2FA for the given user after verifying their current password.

  Returns `:ok` or `{:error, reason}`.
  """
  defdelegate disable_two_factor(user, current_password), to: TwoFactor, as: :disable

  # ---------------------------------------------------------------------------
  # Account deletion (GDPR)
  # ---------------------------------------------------------------------------

  @doc """
  Deletes a user account after password confirmation.

  Steps:
  1. Verifies the supplied password against the stored hash.
  2. Checks for active tickets or pending transactions (TODO: implement once
     the tickets table exists).
  3. Sends a confirmation email via an Oban job.
  4. Anonymizes the user record (email, username, phone, avatar_url,
     password_hash, verified_at) while preserving audit logs.
  5. Deletes all refresh tokens and sessions for the user.
  6. Writes an audit log entry for the deletion.

  Returns `{:ok, :account_deleted}` or `{:error, reason}`.

  Requirements: 9.3, 9.4, 9.5, 9.6, 9.7
  """
  def delete_account(%User{} = user, password) do
    with :ok <- verify_password_for_deletion(user, password),
         :ok <- check_active_tickets(user),
         :ok <- enqueue_deletion_confirmation_email(user),
         {:ok, _} <- anonymize_and_cleanup(user) do
      log_account_deletion(user.id)
      {:ok, :account_deleted}
    end
  end

  defp verify_password_for_deletion(%User{password_hash: hash}, password) do
    if Bcrypt.verify_pass(password, hash) do
      :ok
    else
      {:error, :invalid_password}
    end
  end

  # Requirement 9.6: prevent account deletion when the user has active or
  # pending tickets. They must cancel or transfer them first.
  defp check_active_tickets(%User{id: user_id}) do
    import Ecto.Query

    count =
      from(t in Zeny.Tickets.Ticket,
        where: t.user_id == ^user_id and t.status in ["active", "pending"]
      )
      |> Repo.aggregate(:count)

    if count > 0 do
      {:error, :has_active_tickets}
    else
      :ok
    end
  end

  defp enqueue_deletion_confirmation_email(%User{} = user) do
    %{"user_id" => user.id, "email" => user.email, "language" => user.language || "ES"}
    |> SendAccountDeletionEmail.new()
    |> Oban.insert!()

    :ok
  end

  defp anonymize_and_cleanup(%User{} = user) do
    # Use a random bcrypt hash so the account cannot be logged into.
    dummy_hash = Bcrypt.hash_pwd_salt(Ecto.UUID.generate(), log_rounds: 12)
    # Truncate UUID to 8 chars so "deleted_<8chars>" stays within the 30-char DB constraint
    short_id = String.slice(user.id, 0, 8)

    anonymized_attrs = %{
      email: "deleted_#{user.id}@deleted.zeny.es",
      username: "deleted_#{short_id}",
      phone: nil,
      avatar_url: nil,
      password_hash: dummy_hash,
      verified_at: nil
    }

    Multi.new()
    |> Multi.update(:user, User.anonymize_changeset(user, anonymized_attrs))
    |> Multi.delete_all(:refresh_tokens, from(rt in RefreshToken, where: rt.user_id == ^user.id))
    |> Multi.delete_all(:sessions, from(s in Session, where: s.user_id == ^user.id))
    |> Repo.transaction()
    |> case do
      {:ok, result} -> {:ok, result}
      {:error, _op, reason, _changes} -> {:error, reason}
    end
  end

  defp log_account_deletion(user_id) do
    Audit.log(user_id, "account_deleted", "user", user_id)
  end

  # ---------------------------------------------------------------------------
  # Global role management
  # ---------------------------------------------------------------------------

  @doc """
  Updates a user's global role. Only callable by SUPERADMIN.
  Audit-logs the change BEFORE executing.
  Returns `{:ok, user}` or `{:error, changeset}`.
  """
  @spec update_global_role(User.t(), String.t(), String.t()) ::
          {:ok, User.t()} | {:error, Ecto.Changeset.t()}
  def update_global_role(%User{} = user, new_role, actor_id) do
    Audit.log(actor_id, "global_role_changed", "user", user.id, %{
      from: user.global_role,
      to: new_role
    })

    user
    |> User.global_role_changeset(%{global_role: new_role})
    |> Repo.update()
  end

  # ---------------------------------------------------------------------------
  # Data export (GDPR)
  # ---------------------------------------------------------------------------

  @doc """
  Enqueues an async data export job for the given user.

  The job runs in the `:exports` Oban queue, collects all user data
  (profile, company roles, events, audit logs), uploads a JSON file to S3,
  and emails the user a presigned download link valid for 48 hours.

  Returns `{:ok, :export_queued}`.

  Requirements: 9.1, 9.2
  """
  def request_data_export(user_id) do
    %{"user_id" => user_id}
    |> DataExportWorker.new()
    |> Oban.insert!()

    {:ok, :export_queued}
  end
end
