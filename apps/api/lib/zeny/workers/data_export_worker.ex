defmodule Zeny.Workers.DataExportWorker do
  use Oban.Worker, queue: :exports, max_attempts: 3

  @moduledoc """
  Oban worker that generates a GDPR data export for a user.

  Steps:
  1. Fetches all user data: profile, company roles, events for those companies,
     and audit logs for the user.
  2. Serialises the data to JSON.
  3. Uploads the JSON file to S3 with a private ACL.
  4. Generates a presigned URL valid for 48 hours.
  5. Sends an email to the user with the download link.

  Job args:
  - `"user_id"` — UUID of the user whose data is being exported.

  Requirements: 9.1, 9.2
  """

  require Logger

  import Ecto.Query

  alias Zeny.Accounts.User
  alias Zeny.Accounts.UserCompanyRole
  alias Zeny.Mailer
  alias Zeny.Repo
  alias Zeny.Storage

  @presigned_url_ttl_seconds 48 * 60 * 60

  @impl Oban.Worker
  @doc "Performs the data export job for the given user_id."
  def perform(%Oban.Job{args: %{"user_id" => user_id}}) do
    with {:ok, user} <- fetch_user(user_id),
         {:ok, payload} <- build_export_payload(user),
         {:ok, json} <- encode_json(payload),
         {:ok, presigned_url} <- upload_and_sign(user_id, json),
         :ok <- send_export_email(user.email, presigned_url) do
      Logger.info("[DataExportWorker] Export complete for user=#{user_id}")
      :ok
    else
      {:error, :user_not_found} ->
        Logger.warning("[DataExportWorker] User #{user_id} not found, skipping export")
        :ok

      {:error, reason} ->
        Logger.error("[DataExportWorker] Export failed for user=#{user_id}: #{inspect(reason)}")
        {:error, reason}
    end
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp fetch_user(user_id) do
    case Repo.get(User, user_id) do
      nil -> {:error, :user_not_found}
      user -> {:ok, user}
    end
  end

  defp build_export_payload(%User{} = user) do
    company_roles = fetch_company_roles(user.id)
    company_ids = Enum.map(company_roles, & &1.company_id)
    events = fetch_events_for_companies(company_ids)
    audit_logs = fetch_audit_logs(user.id)

    payload = %{
      exported_at: DateTime.utc_now() |> DateTime.to_iso8601(),
      profile: serialize_user(user),
      company_roles: Enum.map(company_roles, &serialize_company_role/1),
      events: Enum.map(events, &serialize_event/1),
      audit_logs: Enum.map(audit_logs, &serialize_audit_log/1)
    }

    {:ok, payload}
  end

  defp fetch_company_roles(user_id) do
    Repo.all(from ucr in UserCompanyRole, where: ucr.user_id == ^user_id)
  end

  defp fetch_events_for_companies([]) do
    []
  end

  defp fetch_events_for_companies(company_ids) do
    Repo.all(
      from e in "events",
        where: e.company_id in ^company_ids,
        select: %{
          id: e.id,
          company_id: e.company_id,
          venue_id: e.venue_id,
          title: e.title,
          description: e.description,
          category: e.category,
          start_date: e.start_date,
          end_date: e.end_date,
          visibility: e.visibility,
          inserted_at: e.inserted_at,
          updated_at: e.updated_at
        }
    )
  end

  defp fetch_audit_logs(user_id) do
    Repo.all(
      from a in "audit_logs",
        where: a.user_id == ^user_id,
        order_by: [desc: a.inserted_at],
        select: %{
          id: a.id,
          action: a.action,
          resource_type: a.resource_type,
          resource_id: a.resource_id,
          metadata: a.metadata,
          inserted_at: a.inserted_at
        }
    )
  end

  defp serialize_user(%User{} = user) do
    %{
      id: user.id,
      email: user.email,
      username: user.username,
      phone: user.phone,
      phone_verified: user.phone_verified,
      avatar_url: user.avatar_url,
      language: user.language,
      theme: user.theme,
      notification_preferences: user.notification_preferences,
      global_role: user.global_role,
      verified_at: format_datetime(user.verified_at),
      inserted_at: format_datetime(user.inserted_at),
      updated_at: format_datetime(user.updated_at)
    }
  end

  defp serialize_company_role(%UserCompanyRole{} = ucr) do
    %{
      company_id: ucr.company_id,
      role: ucr.role,
      created_at: format_datetime(ucr.created_at)
    }
  end

  defp serialize_event(event) do
    %{
      id: format_uuid(event.id),
      company_id: format_uuid(event.company_id),
      venue_id: format_uuid(event.venue_id),
      title: event.title,
      description: event.description,
      category: event.category,
      start_date: format_datetime(event.start_date),
      end_date: format_datetime(event.end_date),
      visibility: event.visibility,
      inserted_at: format_datetime(event.inserted_at),
      updated_at: format_datetime(event.updated_at)
    }
  end

  defp serialize_audit_log(log) do
    %{
      id: format_uuid(log.id),
      action: log.action,
      resource_type: log.resource_type,
      resource_id: format_uuid(log.resource_id),
      metadata: log.metadata,
      inserted_at: format_datetime(log.inserted_at)
    }
  end

  defp format_datetime(nil), do: nil
  defp format_datetime(%DateTime{} = dt), do: DateTime.to_iso8601(dt)
  defp format_datetime(%NaiveDateTime{} = ndt), do: NaiveDateTime.to_iso8601(ndt)

  defp format_uuid(nil), do: nil

  defp format_uuid(uuid) when is_binary(uuid) do
    case Ecto.UUID.cast(uuid) do
      {:ok, str} -> str
      :error -> uuid
    end
  end

  defp encode_json(payload) do
    case Jason.encode(payload, pretty: true) do
      {:ok, json} -> {:ok, json}
      {:error, reason} -> {:error, {:json_encode_failed, reason}}
    end
  end

  defp upload_and_sign(user_id, json) do
    key = "exports/#{user_id}/data_export_#{:os.system_time(:second)}.json"
    bucket = Storage.bucket_name()

    with {:ok, _url} <- Storage.upload(key, json, "application/json", acl: "private") do
      generate_presigned_url(bucket, key)
    end
  end

  defp generate_presigned_url(bucket, key) do
    config = ExAws.Config.new(:s3)

    opts = [
      expires_in: @presigned_url_ttl_seconds,
      virtual_host: false
    ]

    case ExAws.S3.presigned_url(config, :get, bucket, key, opts) do
      {:ok, url} -> {:ok, url}
      {:error, reason} -> {:error, {:presign_failed, reason}}
    end
  end

  defp send_export_email(email, presigned_url) do
    email
    |> build_export_email(presigned_url)
    |> Mailer.deliver()

    :ok
  end

  defp build_export_email(to_email, download_url) do
    Swoosh.Email.new()
    |> Swoosh.Email.to(to_email)
    |> Swoosh.Email.from({"ZENY", "noreply@zeny.es"})
    |> Swoosh.Email.subject("Your ZENY data export is ready")
    |> Swoosh.Email.text_body("""
    Hi,

    Your ZENY data export is ready for download.

    Click the link below to download your data (link expires in 48 hours):

    #{download_url}

    This file contains all data associated with your ZENY account, including
    your profile, company roles, events, and activity logs.

    If you did not request this export, please contact support immediately.

    — The ZENY Team
    """)
  end
end
