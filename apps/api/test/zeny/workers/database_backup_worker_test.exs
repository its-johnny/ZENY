defmodule Zeny.Workers.DatabaseBackupWorkerTest do
  use Zeny.DataCase, async: true

  @moduledoc "Unit tests for DatabaseBackupWorker."

  alias Zeny.Workers.DatabaseBackupWorker

  describe "perform/1" do
    test "returns error when DATABASE_URL is not set" do
      # Ensure DATABASE_URL is absent for this test
      original = System.get_env("DATABASE_URL")

      try do
        System.delete_env("DATABASE_URL")
        assert {:error, :database_url_not_configured} =
                 DatabaseBackupWorker.perform(%Oban.Job{args: %{}})
      after
        if original, do: System.put_env("DATABASE_URL", original)
      end
    end

    test "returns error when DATABASE_URL is empty string" do
      original = System.get_env("DATABASE_URL")

      try do
        System.put_env("DATABASE_URL", "")
        assert {:error, :database_url_not_configured} =
                 DatabaseBackupWorker.perform(%Oban.Job{args: %{}})
      after
        if original do
          System.put_env("DATABASE_URL", original)
        else
          System.delete_env("DATABASE_URL")
        end
      end
    end
  end
end
