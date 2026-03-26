defmodule Zeny.Workers.SearchIndexWorker do
  @moduledoc """
  Oban worker for indexing or removing individual events in Meilisearch.

  Scheduled by the Events context after publish/archive operations.
  Failures are retried automatically by Oban — safe to fire-and-forget.

  Requirements: 56.2, 56.3
  """

  use Oban.Worker,
    queue: :search,
    max_attempts: 3,
    unique: [period: 30, fields: [:args]]

  alias Zeny.{Events, Search}

  require Logger

  @impl Oban.Worker
  @doc """
  Performs a search index update for a single event.

  Args:
    - `"action"` — `"index"` to add/update, `"remove"` to delete
    - `"event_id"` — UUID string of the event
  """
  def perform(%Oban.Job{args: %{"action" => "index", "event_id" => event_id}}) do
    case Events.get_event(event_id) do
      nil ->
        Logger.warning("SearchIndexWorker: event #{event_id} not found, skipping index")
        :ok

      event ->
        Search.index_event(event)
    end
  end

  def perform(%Oban.Job{args: %{"action" => "remove", "event_id" => event_id}}) do
    Search.remove_event(event_id)
  end

  @doc "Builds a job to index an event after publish."
  @spec new_index(binary()) :: Oban.Job.changeset()
  def new_index(event_id) do
    new(%{"action" => "index", "event_id" => event_id})
  end

  @doc "Builds a job to remove an event from the index after archive."
  @spec new_remove(binary()) :: Oban.Job.changeset()
  def new_remove(event_id) do
    new(%{"action" => "remove", "event_id" => event_id})
  end
end
