defmodule Zeny.LogFilter do
  @moduledoc """
  Erlang `:logger` filter that sanitizes sensitive data from all log output.

  Intercepts log events and applies `Zeny.LogSanitizer` to:
  - Log message strings
  - Log metadata maps

  This ensures that secrets, tokens, passwords, and API keys never appear in
  log output regardless of where the log call originates.

  ## Attachment

  The filter is attached at application startup via `Zeny.Application.start/2`
  using `:logger.add_handler_filter/3`:

      :logger.add_handler_filter(:default, :zeny_sanitize, {&Zeny.LogFilter.filter/2, :ok})

  Requirements: 20.7, 72.7
  """

  @doc """
  Erlang `:logger` filter callback.

  Receives a log event map and extra configuration. Returns the (possibly
  modified) log event to keep it, or `:stop` to drop it.

  This filter never drops events — it only sanitizes their content.
  """
  @spec filter(:logger.log_event(), term()) :: :logger.log_event() | :stop | :ignore
  def filter(%{msg: msg, meta: meta} = event, _extra) do
    try do
      sanitized_msg = sanitize_msg(msg)
      sanitized_meta = sanitize_meta(meta)

      %{event | msg: sanitized_msg, meta: sanitized_meta}
    rescue
      _ -> event
    catch
      _, _ -> event
    end
  end

  def filter(event, _extra), do: event

  # ---------------------------------------------------------------------------
  # Private helpers
  # ---------------------------------------------------------------------------

  # Sanitize the message portion of a log event.
  # Erlang logger messages can be in several formats:
  #   {:string, iodata}
  #   {:report, map | keyword}
  #   {format_string, args}
  defp sanitize_msg({:string, iodata}) do
    str = IO.iodata_to_binary(iodata)
    {:string, Zeny.LogSanitizer.sanitize_string(str)}
  end

  defp sanitize_msg({:report, report}) when is_map(report) do
    {:report, Zeny.LogSanitizer.sanitize(report)}
  end

  defp sanitize_msg({:report, report}) when is_list(report) do
    {:report, Zeny.LogSanitizer.sanitize(report)}
  end

  defp sanitize_msg({format, args}) when is_binary(format) and is_list(args) do
    # Sanitize the format string and each argument
    sanitized_format = Zeny.LogSanitizer.sanitize_string(format)

    sanitized_args =
      Enum.map(args, fn
        arg when is_binary(arg) -> Zeny.LogSanitizer.sanitize_string(arg)
        arg when is_map(arg) -> Zeny.LogSanitizer.sanitize(arg)
        arg when is_list(arg) -> Zeny.LogSanitizer.sanitize(arg)
        arg -> arg
      end)

    {sanitized_format, sanitized_args}
  end

  defp sanitize_msg(other), do: other

  # Sanitize the metadata map of a log event.
  defp sanitize_meta(meta) when is_map(meta) do
    Zeny.LogSanitizer.sanitize(meta)
  end

  defp sanitize_meta(other), do: other
end
