defmodule Zeny.ErrorTracker do
  @moduledoc """
  Centralised error-tracking wrapper around Sentry.

  In staging and production (when `:zeny, :sentry_enabled` is `true`) all
  calls are forwarded to the Sentry SDK.  In development and test the calls
  fall back to `Logger` so that errors are still visible without requiring a
  live Sentry project.

  ## Sensitive-data sanitisation

  All context maps are passed through `Zeny.LogSanitizer.sanitize/1` before
  being sent to Sentry, ensuring that passwords, tokens, secrets, and
  authorization headers are never included in error reports.

  ## Usage

      # Capture an exception with optional extra context
      Zeny.ErrorTracker.capture_exception(exception, %{user_id: 42})

      # Capture a plain message at a given level
      Zeny.ErrorTracker.capture_message("Payment gateway timeout", level: :warning)

      # Set per-process user context (call once per request/job)
      Zeny.ErrorTracker.set_user_context(%{id: 42, email: "alice@example.com"})

      # Set per-process request context (call once per request)
      Zeny.ErrorTracker.set_request_context(%{method: "POST", url: "/graphql", request_id: "abc"})

  Requirements: 20.1, 20.2
  """

  require Logger

  # ---------------------------------------------------------------------------
  # Public API
  # ---------------------------------------------------------------------------

  @doc """
  Captures an exception and sends it to Sentry (or logs it in dev/test).

  ## Options

  Any key-value pairs in `context` are forwarded as Sentry `extra` data after
  sanitisation.  You may also pass standard Sentry opts such as `level:`,
  `tags:`, or `user:`.
  """
  @spec capture_exception(Exception.t(), map() | keyword()) :: :ok
  def capture_exception(exception, context \\ %{}) do
    sanitized = sanitize_context(context)

    if sentry_enabled?() do
      opts = build_sentry_opts(sanitized)
      Sentry.capture_exception(exception, opts)
      :ok
    else
      Logger.error(
        "[ErrorTracker] #{Exception.message(exception)}",
        context: sanitized
      )

      :ok
    end
  end

  @doc """
  Captures a plain message and sends it to Sentry (or logs it in dev/test).

  ## Options

  - `level:` — `:debug | :info | :warning | :error | :fatal` (default `:error`)
  - Any other key-value pairs are forwarded as Sentry `extra` data.
  """
  @spec capture_message(String.t(), map() | keyword()) :: :ok
  def capture_message(message, context \\ %{}) do
    sanitized = sanitize_context(context)
    level = extract_level(sanitized)

    if sentry_enabled?() do
      opts = build_sentry_opts(sanitized)
      Sentry.capture_message(message, opts)
      :ok
    else
      log_fn = level_to_logger(level)
      log_fn.("[ErrorTracker] #{message}", context: sanitized)
      :ok
    end
  end

  @doc """
  Sets user context for the current process.

  The context is attached to all subsequent Sentry events originating from
  this process.  Sensitive fields are sanitised before being stored.

  Accepted keys: `:id`, `:email`, `:username` (and string equivalents).
  """
  @spec set_user_context(map()) :: :ok
  def set_user_context(user) when is_map(user) do
    sanitized = Zeny.LogSanitizer.sanitize(user)

    if sentry_enabled?() do
      Sentry.Context.set_user_context(sanitized)
    end

    :ok
  end

  @doc """
  Sets request context for the current process.

  The context is attached to all subsequent Sentry events originating from
  this process.  Sensitive fields are sanitised before being stored.

  Accepted keys: `:method`, `:url`, `:request_id` (and string equivalents).
  """
  @spec set_request_context(map()) :: :ok
  def set_request_context(request) when is_map(request) do
    sanitized = Zeny.LogSanitizer.sanitize(request)

    if sentry_enabled?() do
      Sentry.Context.set_request_context(sanitized)
    end

    :ok
  end

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  defp sentry_enabled? do
    Application.get_env(:zeny, :sentry_enabled, false)
  end

  # Sanitise a context value that may be a map or keyword list.
  defp sanitize_context(context) when is_map(context) do
    Zeny.LogSanitizer.sanitize(context)
  end

  defp sanitize_context(context) when is_list(context) do
    context
    |> Enum.into(%{})
    |> Zeny.LogSanitizer.sanitize()
  end

  defp sanitize_context(_), do: %{}

  # Build the keyword list of options expected by Sentry.capture_*/2.
  defp build_sentry_opts(sanitized) when is_map(sanitized) do
    level = extract_level(sanitized)
    extra = Map.drop(sanitized, [:level, "level"])

    [level: level, extra: extra]
  end

  # Extract the :level key from the context map (defaults to :error).
  defp extract_level(context) when is_map(context) do
    Map.get(context, :level) || Map.get(context, "level") || :error
  end

  # Map Sentry level atoms to Logger functions.
  defp level_to_logger(:debug), do: &Logger.debug/2
  defp level_to_logger(:info), do: &Logger.info/2
  defp level_to_logger(:warning), do: &Logger.warning/2
  defp level_to_logger(:warn), do: &Logger.warning/2
  defp level_to_logger(:fatal), do: &Logger.error/2
  defp level_to_logger(_), do: &Logger.error/2
end
