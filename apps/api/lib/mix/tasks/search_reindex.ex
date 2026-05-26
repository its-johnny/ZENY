defmodule Mix.Tasks.Search.Reindex do
  @moduledoc """
  Re-indexes all published events into Meilisearch.

  Queries the database for all events with visibility "published" and
  bulk-indexes them into the Meilisearch `events` index. Also configures
  the index settings (searchable, filterable, sortable attributes).

  Useful after a fresh database seed when Oban workers may not have
  processed the search index jobs (e.g., Oban was not running during seed).

  ## Usage

      mix search.reindex

  Or via the WSL helper:

      bash run_in_api.sh mix search.reindex

  ## Prerequisites

  - Meilisearch must be running (default: http://localhost:7700)
  - Database must be migrated and seeded

  Run this after demo seeding if the search index was not updated by workers.
  """

  use Mix.Task

  @shortdoc "Re-index all published events into Meilisearch"

  @impl Mix.Task
  def run(_args) do
    Mix.Task.run("app.start")

    alias Zeny.Events
    alias Zeny.Search

    Mix.shell().info("🔍 Configuring Meilisearch index settings...")

    case Search.configure_index() do
      :ok ->
        Mix.shell().info("  [✓] Index settings configured")

      {:error, reason} ->
        Mix.shell().error("  [✗] Failed to configure index: #{inspect(reason)}")
        Mix.shell().error("      Is Meilisearch running at #{meili_url()}?")
        exit({:shutdown, 1})
    end

    Mix.shell().info("🔍 Fetching published events from database...")

    events = Events.list_published_events()
    count = length(events)

    if count == 0 do
      Mix.shell().info("  [!] No published events found. Nothing to index.")
      Mix.shell().info("      Run the demo seed first:")
      Mix.shell().info("        bash run_in_api.sh mix run priv/repo/seeds/demo.exs")
    else
      Mix.shell().info("  Found #{count} published events")
      Mix.shell().info("🔍 Bulk indexing into Meilisearch...")

      case Search.bulk_index_events(events) do
        :ok ->
          Mix.shell().info("  [✓] #{count} events submitted for indexing")

          Mix.shell().info("🔍 Waiting for Meilisearch to finish indexing...")

          case Search.wait_for_indexing() do
            :ok ->
              Mix.shell().info("  [✓] Indexing complete")

            {:error, :timeout} ->
              Mix.shell().info("  [!] Timed out waiting for indexing (may still be processing)")
          end

        {:error, reason} ->
          Mix.shell().error("  [✗] Bulk index failed: #{inspect(reason)}")
          exit({:shutdown, 1})
      end
    end

    Mix.shell().info("")
    Mix.shell().info("✅ Search reindex complete!")
  end

  defp meili_url do
    Application.get_env(:zeny, :meilisearch, []) |> Keyword.get(:url, "http://localhost:7700")
  end
end
