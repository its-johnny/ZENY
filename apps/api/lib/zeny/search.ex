defmodule Zeny.Search do
  @moduledoc """
  Meilisearch client for event full-text search.

  Provides index configuration, document indexing/removal, and search queries.
  Falls back gracefully when Meilisearch is unavailable — callers receive
  `{:error, :unavailable}` and should fall back to database queries.

  Requirements: 56.1, 56.2, 56.3, 56.4, 56.5, 56.6, 56.7
  """

  require Logger

  @index_uid "events"
  @request_timeout 5_000

  # ---------------------------------------------------------------------------
  # Index configuration
  # ---------------------------------------------------------------------------

  @doc """
  Configures the events search index with searchable, filterable, and sortable
  attributes. Should be called during application startup.

  Requirements: 56.4, 56.5
  """
  @spec configure_index() :: :ok | {:error, term()}
  def configure_index do
    settings = %{
      searchableAttributes: ["title", "description", "category", "tags"],
      filterableAttributes: ["category", "visibility", "company_id", "start_date"],
      sortableAttributes: ["start_date", "created_at"]
    }

    case request(:patch, "/indexes/#{@index_uid}/settings", settings) do
      {:ok, _} ->
        :ok

      {:error, reason} ->
        Logger.warning("Failed to configure Meilisearch index: #{inspect(reason)}")
        {:error, reason}
    end
  end

  # ---------------------------------------------------------------------------
  # Document indexing
  # ---------------------------------------------------------------------------

  @doc """
  Adds or updates an event in the search index.
  Called after an event is published.

  Requirements: 56.2
  """
  @spec index_event(map()) :: :ok | {:error, term()}
  def index_event(event) do
    document = build_document(event)

    case request(:post, "/indexes/#{@index_uid}/documents?primaryKey=id", [document]) do
      {:ok, _} ->
        :ok

      {:error, reason} ->
        Logger.warning("Failed to index event #{event.id}: #{inspect(reason)}")
        {:error, reason}
    end
  end

  @doc """
  Removes an event from the search index.
  Called after an event is archived or deleted.

  Requirements: 56.3
  """
  @spec remove_event(binary()) :: :ok | {:error, term()}
  def remove_event(event_id) do
    case request(:delete, "/indexes/#{@index_uid}/documents/#{event_id}") do
      {:ok, _} ->
        :ok

      {:error, reason} ->
        Logger.warning("Failed to remove event #{event_id} from index: #{inspect(reason)}")
        {:error, reason}
    end
  end

  @doc """
  Waits until all pending Meilisearch tasks have completed.
  Polls the tasks endpoint until no tasks are in "enqueued" or "processing" state.
  Useful in tests and synchronous indexing scenarios.
  Times out after 10 seconds.
  """
  @spec wait_for_indexing() :: :ok | {:error, :timeout}
  def wait_for_indexing(attempts \\ 20)
  def wait_for_indexing(0), do: {:error, :timeout}

  def wait_for_indexing(attempts) do
    case request(:get, "/tasks?statuses=enqueued,processing&limit=1") do
      {:ok, %{"results" => []}} ->
        :ok

      {:ok, _} ->
        Process.sleep(500)
        wait_for_indexing(attempts - 1)

      {:error, _} ->
        Process.sleep(500)
        wait_for_indexing(attempts - 1)
    end
  end

  @doc """
  Replaces all documents in the index with a fresh set of published events.
  Used for full resync.

  Requirements: 56.7
  """
  @spec bulk_index_events(list(map())) :: :ok | {:error, term()}
  def bulk_index_events([]), do: :ok

  def bulk_index_events(events) do
    documents = Enum.map(events, &build_document/1)

    case request(:post, "/indexes/#{@index_uid}/documents?primaryKey=id", documents) do
      {:ok, _} ->
        :ok

      {:error, reason} ->
        Logger.warning("Meilisearch bulk index failed: #{inspect(reason)}")
        {:error, reason}
    end
  end

  # ---------------------------------------------------------------------------
  # Search
  # ---------------------------------------------------------------------------

  @doc """
  Searches events in the Meilisearch index.

  Accepted params:
    - `:query`      — full-text query string (required)
    - `:category`   — filter by category string (optional)
    - `:from_date`  — `%DateTime{}` lower bound on start_date (optional)
    - `:to_date`    — `%DateTime{}` upper bound on start_date (optional)
    - `:company_id` — filter by company UUID (optional)
    - `:limit`      — page size, default 20 (optional)
    - `:offset`     — page offset, default 0 (optional)

  Returns:
    - `{:ok, [hit_map]}` — list of Meilisearch hit documents
    - `{:error, :unavailable}` — Meilisearch is down; caller should fall back to DB

  Requirements: 56.4, 56.5, 56.6
  """
  @spec search_events(map()) :: {:ok, list(map())} | {:error, :unavailable}
  def search_events(params) do
    body =
      %{
        q: Map.get(params, :query, ""),
        limit: Map.get(params, :limit, 20),
        offset: Map.get(params, :offset, 0),
        sort: ["start_date:asc"]
      }
      |> maybe_put_filter(build_filter(params))

    case request(:post, "/indexes/#{@index_uid}/search", body) do
      {:ok, %{"hits" => hits}} ->
        {:ok, hits}

      {:error, _reason} ->
        {:error, :unavailable}
    end
  end

  # ---------------------------------------------------------------------------
  # Public helpers (exposed for testing)
  # ---------------------------------------------------------------------------

  @doc """
  Builds a Meilisearch document map from an event struct.
  Dates are stored as Unix timestamps for range filtering.
  """
  @spec build_document(map()) :: map()
  def build_document(event) do
    %{
      id: event.id,
      title: event.title,
      description: event.description || "",
      category: to_string(event.category),
      tags: event.tags || [],
      company_id: event.company_id,
      visibility: to_string(event.visibility),
      start_date: to_unix(event.start_date),
      created_at: to_unix(event.inserted_at)
    }
  end

  @doc """
  Builds a Meilisearch filter string from search params.
  Always includes `visibility = "published"` to prevent draft leaks.
  """
  @spec build_filter(map()) :: String.t()
  def build_filter(params) do
    [
      ~s(visibility = "published"),
      maybe_filter("company_id", Map.get(params, :company_id)),
      maybe_filter("category", Map.get(params, :category)),
      maybe_range_filter("start_date", ">=", params[:from_date]),
      maybe_range_filter("start_date", "<=", params[:to_date])
    ]
    |> Enum.reject(&is_nil/1)
    |> Enum.join(" AND ")
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp maybe_put_filter(body, ""), do: body
  defp maybe_put_filter(body, filter), do: Map.put(body, :filter, filter)

  defp maybe_filter(_field, nil), do: nil
  defp maybe_filter(field, value), do: ~s(#{field} = "#{value}")

  defp maybe_range_filter(_field, _op, nil), do: nil

  defp maybe_range_filter(field, op, %DateTime{} = dt),
    do: "#{field} #{op} #{DateTime.to_unix(dt)}"

  defp maybe_range_filter(field, op, %NaiveDateTime{} = ndt) do
    unix = ndt |> DateTime.from_naive!("Etc/UTC") |> DateTime.to_unix()
    "#{field} #{op} #{unix}"
  end

  defp to_unix(%DateTime{} = dt), do: DateTime.to_unix(dt)

  defp to_unix(%NaiveDateTime{} = ndt),
    do: ndt |> DateTime.from_naive!("Etc/UTC") |> DateTime.to_unix()

  defp to_unix(nil), do: 0

  defp base_url do
    Application.get_env(:zeny, :meilisearch, []) |> Keyword.get(:url, "http://localhost:7700")
  end

  defp api_key do
    Application.get_env(:zeny, :meilisearch, []) |> Keyword.get(:api_key, "")
  end

  defp request(method, path, body \\ nil) do
    headers = [
      {"content-type", "application/json"},
      {"authorization", "Bearer #{api_key()}"}
    ]

    encoded_body =
      case body do
        nil -> ""
        b -> Jason.encode!(b)
      end

    req = Finch.build(method, base_url() <> path, headers, encoded_body)

    case Finch.request(req, Zeny.Finch, receive_timeout: @request_timeout) do
      {:ok, %Finch.Response{status: status, body: resp_body}} when status in 200..299 ->
        {:ok, Jason.decode!(resp_body)}

      {:ok, %Finch.Response{body: resp_body}} ->
        {:error, Jason.decode!(resp_body)}

      {:error, reason} ->
        {:error, reason}
    end
  end
end
