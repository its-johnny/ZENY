defmodule Zeny.GracefulDegradation do
  @moduledoc """
  Graceful degradation patterns for external service failures.

  Provides fallback behavior when Redis, Meilisearch, email, or file storage
  services are unavailable. The system continues operating in a degraded mode
  rather than failing completely.

  Requirements: 68.1, 68.2, 68.3, 68.4, 68.5, 68.6, 68.7
  """

  require Logger

  alias Zeny.GracefulDegradation.ServiceHealth

  # ---------------------------------------------------------------------------
  # Cache (Redis) fallback — Requirements: 68.1
  # ---------------------------------------------------------------------------

  @doc """
  Wraps a cache operation with graceful degradation.

  If Redis is unavailable, executes the fallback function instead.
  Logs a degraded service warning on failure.

  ## Examples

      GracefulDegradation.with_cache_fallback(
        fn -> Zeny.Cache.get("key") end,
        fn -> Zeny.Repo.get(Event, id) end
      )
  """
  @spec with_cache_fallback((() -> term()), (() -> term())) :: term()
  def with_cache_fallback(cache_fn, fallback_fn) do
    try do
      cache_fn.()
    catch
      :exit, reason ->
        log_degradation(:redis, reason)
        ServiceHealth.report_unhealthy(:redis)
        fallback_fn.()
    end
  end

  @doc """
  Cache-aside pattern with graceful degradation.

  Attempts to read from cache first. On cache miss or Redis failure,
  executes the data function. On Redis failure, skips caching the result.

  Returns the value from cache or from the data function.

  Requirements: 68.1
  """
  @spec fetch_with_fallback(String.t(), pos_integer(), (() -> term())) :: {:ok, term()}
  def fetch_with_fallback(key, ttl \\ 300, data_fn) do
    case safe_cache_get(key) do
      {:ok, value} ->
        {:ok, value}

      {:error, :not_found} ->
        value = data_fn.()
        safe_cache_set(key, value, ttl)
        {:ok, value}

      {:error, :redis_unavailable} ->
        value = data_fn.()
        {:ok, value}
    end
  end

  # ---------------------------------------------------------------------------
  # Search fallback — Requirements: 68.2
  # ---------------------------------------------------------------------------

  @doc """
  Searches events with fallback to database ILIKE queries when Meilisearch
  is unavailable.

  Returns `{:ok, results}` in both cases. The caller does not need to
  distinguish between search engine and database results.

  Requirements: 68.2
  """
  @spec search_with_fallback(map(), (() -> term())) :: {:ok, term()}
  def search_with_fallback(params, db_fallback_fn) do
    case Zeny.Search.search_events(params) do
      {:ok, hits} ->
        ServiceHealth.report_healthy(:meilisearch)
        {:ok, hits}

      {:error, :unavailable} ->
        log_degradation(:meilisearch, :unavailable)
        ServiceHealth.report_unhealthy(:meilisearch)
        {:ok, db_fallback_fn.()}
    end
  end

  # ---------------------------------------------------------------------------
  # Email fallback — Requirements: 68.3
  # ---------------------------------------------------------------------------

  @doc """
  Delivers an email with graceful degradation.

  If the email service is unavailable, the email is already queued via Oban
  with exponential backoff. This function provides an additional layer that
  logs the degradation and ensures the system doesn't crash.

  Requirements: 68.3
  """
  @spec deliver_email_with_fallback(Swoosh.Email.t()) ::
          {:ok, term()} | {:queued, :retry_later}
  def deliver_email_with_fallback(email) do
    case Zeny.Mailer.deliver(email) do
      {:ok, _} = success ->
        ServiceHealth.report_healthy(:email)
        success

      {:error, reason} ->
        log_degradation(:email, reason)
        ServiceHealth.report_unhealthy(:email)
        # Oban handles retry with exponential backoff
        {:queued, :retry_later}
    end
  end

  # ---------------------------------------------------------------------------
  # File storage fallback — Requirements: 68.4
  # ---------------------------------------------------------------------------

  @doc """
  Wraps a file storage operation with graceful degradation.

  Unlike other services, file storage cannot fall back to an alternative.
  Returns a user-friendly error and logs the incident for investigation.

  Requirements: 68.4
  """
  @spec with_storage_fallback((() -> term())) ::
          {:ok, term()} | {:error, :storage_unavailable}
  def with_storage_fallback(storage_fn) do
    case storage_fn.() do
      {:ok, _} = success ->
        ServiceHealth.report_healthy(:storage)
        success

      {:error, :upload_failed} = _error ->
        log_degradation(:storage, :upload_failed)
        ServiceHealth.report_unhealthy(:storage)
        {:error, :storage_unavailable}

      {:error, :delete_failed} ->
        log_degradation(:storage, :delete_failed)
        ServiceHealth.report_unhealthy(:storage)
        {:error, :storage_unavailable}

      {:error, reason} = error ->
        log_degradation(:storage, reason)
        ServiceHealth.report_unhealthy(:storage)
        error
    end
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp safe_cache_get(key) do
    Zeny.Cache.get(key)
  catch
    :exit, reason ->
      log_degradation(:redis, reason)
      ServiceHealth.report_unhealthy(:redis)
      {:error, :redis_unavailable}
  end

  defp safe_cache_set(key, value, ttl) do
    Zeny.Cache.set(key, value, ttl)
  catch
    :exit, reason ->
      log_degradation(:redis, reason)
      ServiceHealth.report_unhealthy(:redis)
      :ok
  end

  defp log_degradation(service, reason) do
    Logger.warning(
      "[GracefulDegradation] Service degraded",
      service: service,
      reason: inspect(reason)
    )

    :telemetry.execute(
      [:zeny, :degradation, :service_unavailable],
      %{count: 1},
      %{service: service, reason: reason}
    )
  end
end
