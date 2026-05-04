defmodule Zeny.Workers.DatabaseBackupWorker do
  use Oban.Worker, queue: :default, max_attempts: 3

  @moduledoc """
  Oban worker that triggers a PostgreSQL database backup.

  The backup is performed by invoking `pg_dump` with the configured DATABASE_URL
  and uploading the resulting dump to S3 under the `backups/` prefix.

  Scheduled weekly on Sunday at 4 AM via Oban.Plugins.Cron.

  Requirements: 40.1, 40.2
  """

  require Logger

  alias Zeny.Storage

  @impl Oban.Worker
  @doc "Performs the database backup job."
  def perform(%Oban.Job{}) do
    database_url = System.get_env("DATABASE_URL")

    if is_nil(database_url) or database_url == "" do
      Logger.error("[DatabaseBackupWorker] DATABASE_URL is not set, skipping backup")
      {:error, :database_url_not_configured}
    else
      run_backup(database_url)
    end
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp run_backup(database_url) do
    timestamp = DateTime.utc_now() |> DateTime.to_iso8601() |> String.replace(":", "-")
    key = "backups/db_backup_#{timestamp}.sql"

    Logger.info("[DatabaseBackupWorker] Starting database backup to #{key}")

    case execute_pg_dump(database_url) do
      {:ok, dump_data} ->
        upload_backup(key, dump_data)

      {:error, reason} ->
        Logger.error("[DatabaseBackupWorker] pg_dump failed: #{inspect(reason)}")
        {:error, reason}
    end
  end

  defp execute_pg_dump(database_url) do
    case System.cmd("pg_dump", ["--no-password", database_url],
           stderr_to_stdout: false,
           env: [{"PGPASSWORD", extract_password(database_url)}]
         ) do
      {output, 0} ->
        {:ok, output}

      {output, exit_code} ->
        {:error, {:pg_dump_failed, exit_code, output}}
    end
  rescue
    e in ErlangError ->
      {:error, {:pg_dump_not_found, e}}
  end

  defp upload_backup(key, data) do
    case Storage.upload(key, data, "application/sql", acl: "private") do
      {:ok, _url} ->
        Logger.info("[DatabaseBackupWorker] Backup uploaded successfully to #{key}")
        :ok

      {:error, reason} ->
        Logger.error("[DatabaseBackupWorker] Failed to upload backup: #{inspect(reason)}")
        {:error, {:upload_failed, reason}}
    end
  end

  # Extracts the password from a postgres:// URL for use in PGPASSWORD env var.
  # Returns an empty string if no password is present.
  defp extract_password(database_url) do
    case URI.parse(database_url) do
      %URI{userinfo: userinfo} when is_binary(userinfo) ->
        case String.split(userinfo, ":", parts: 2) do
          [_user, password] -> password
          _ -> ""
        end

      _ ->
        ""
    end
  end
end
