defmodule Zeny.Workers.SearchSyncWorker do
  @moduledoc """
  Oban worker for synchronizing the Meilisearch index with the database.

  Scheduled once on application startup. Configures the index settings and
  bulk-indexes all currently published events.

  Requirements: 56.7
  """

  use Oban.Worker,
    queue: :search,
    max_attempts: 3,
    unique: [period: 300]

  alias Zeny.{Events, Search}

  require Logger

  @impl Oban.Worker
  @doc """
  Configures the Meilisearch index and syncs all published events.
  """
  def perform(%Oban.Job{}) do
    Logger.info("SearchSyncWorker: starting full index sync")

    with :ok <- Search.configure_index() do
      events = Events.list_published_events()

      case Search.bulk_index_events(events) do
        :ok ->
          Logger.info("SearchSyncWorker: indexed #{length(events)} events")
          :ok

        {:error, reason} ->
          Logger.error("SearchSyncWorker: bulk index failed: #{inspect(reason)}")
          {:error, reason}
      end
    end
  end
end
