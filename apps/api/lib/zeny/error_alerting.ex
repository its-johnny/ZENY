defmodule Zeny.ErrorAlerting do
  @moduledoc """
  Error alerting helpers for critical errors and error-rate monitoring.

  This module provides two complementary mechanisms:

  1. **Critical-error detection** — `alert_if_critical/2` checks whether an
     error type is in the `@critical_error_types` list and, if so, captures it
     in Sentry at `:fatal` level so that on-call engineers are paged
     immediately.

  2. **Error-rate monitoring** — `check_error_rate/2` accepts a
     `{error_count, window_seconds}` tuple and logs a warning (and sends a
     Sentry message) when the rate exceeds the configured threshold.

  ## Sentry alert rules

  Fine-grained alerting (e.g. PagerDuty integration, Slack notifications,
  per-environment thresholds) **must be configured in the Sentry dashboard
  UI** under *Alerts → Alert Rules*.  Recommended rules:

  - Trigger an alert when the number of `:fatal` events exceeds 1 in any
    5-minute window.
  - Trigger an alert when the total event count exceeds 500 in any 1-minute
    window (complements `check_error_rate/2`).
  - Route critical alerts to PagerDuty; route warning-level alerts to Slack.

  Requirements: 53.6
  """

  require Logger

  # ---------------------------------------------------------------------------
  # Critical error types
  # ---------------------------------------------------------------------------

  @critical_error_types [
    :db_connection_error,
    :payment_error,
    :auth_failure_spike,
    :data_corruption,
    :encryption_failure,
    :secrets_fetch_failure,
    :oban_queue_overflow
  ]

  # Default threshold: 100 errors per 60 seconds
  @default_rate_threshold 100
  @default_window_seconds 60

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc """
  Returns the list of error type atoms that trigger immediate (fatal) alerts.
  """
  @spec critical_error_types() :: [atom()]
  def critical_error_types, do: @critical_error_types

  @doc """
  Checks whether `error_type` is critical and, if so, captures `exception`
  in Sentry at `:fatal` level.

  Non-critical errors are silently ignored by this function — callers should
  use `Zeny.ErrorTracker.capture_exception/2` directly for those.

  ## Examples

      Zeny.ErrorAlerting.alert_if_critical(:payment_error, %RuntimeError{message: "Stripe timeout"})
      # => :ok  (and a fatal Sentry event is sent)

      Zeny.ErrorAlerting.alert_if_critical(:not_critical, %RuntimeError{message: "minor issue"})
      # => :ok  (nothing sent)
  """
  @spec alert_if_critical(atom() | String.t(), Exception.t()) :: :ok
  def alert_if_critical(error_type, exception) do
    if critical?(error_type) do
      Logger.error("[ErrorAlerting] Critical error detected: #{inspect(error_type)}",
        error_type: error_type,
        exception: Exception.message(exception)
      )

      Zeny.ErrorTracker.capture_exception(exception, %{
        level: :fatal,
        error_type: error_type,
        tags: %{critical: true}
      })
    end

    :ok
  end

  @doc """
  Checks whether the observed error rate exceeds the threshold and, if so,
  logs a warning and sends a Sentry message at `:warning` level.

  ## Parameters

  - `{error_count, window_seconds}` — the number of errors observed in the
    given time window.
  - `opts` — optional keyword list:
    - `:threshold` — errors-per-minute threshold (default: #{@default_rate_threshold})
    - `:context` — extra map merged into the Sentry message context

  ## Examples

      Zeny.ErrorAlerting.check_error_rate({250, 60})
      # => :ok  (rate = 250/min > 100/min threshold → warning emitted)

      Zeny.ErrorAlerting.check_error_rate({10, 60})
      # => :ok  (rate = 10/min ≤ threshold → no warning)
  """
  @spec check_error_rate({non_neg_integer(), pos_integer()}, keyword()) :: :ok
  def check_error_rate({error_count, window_seconds}, opts \\ []) do
    threshold = Keyword.get(opts, :threshold, @default_rate_threshold)
    extra_context = Keyword.get(opts, :context, %{})

    # Normalise to errors-per-minute for a consistent threshold comparison.
    rate_per_minute = error_count / max(window_seconds, 1) * @default_window_seconds

    if rate_per_minute > threshold do
      message =
        "High error rate detected: #{Float.round(rate_per_minute, 1)} errors/min " <>
          "(threshold: #{threshold} errors/min, window: #{window_seconds}s)"

      Logger.warning("[ErrorAlerting] #{message}",
        error_count: error_count,
        window_seconds: window_seconds,
        rate_per_minute: rate_per_minute,
        threshold: threshold
      )

      context =
        Map.merge(
          %{
            level: :warning,
            error_count: error_count,
            window_seconds: window_seconds,
            rate_per_minute: rate_per_minute,
            threshold: threshold
          },
          extra_context
        )

      Zeny.ErrorTracker.capture_message(message, context)
    end

    :ok
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp critical?(error_type) when is_atom(error_type) do
    error_type in @critical_error_types
  end

  defp critical?(error_type) when is_binary(error_type) do
    try do
      critical?(String.to_existing_atom(error_type))
    rescue
      ArgumentError -> false
    end
  end

  defp critical?(_), do: false
end
