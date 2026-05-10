defmodule Zeny.Timezone do
  @moduledoc """
  Timezone handling utilities for the ZENY platform.

  All timestamps are stored in UTC in the database (Requirement 63.1).
  This module provides conversion utilities for displaying times in
  user-local or event-local timezones (Requirements 63.2, 63.3, 63.4, 63.6).

  Uses Elixir's built-in Calendar.TimeZone database (requires tzdata or
  Elixir 1.17+ with built-in tz support via :time_zone_database).
  """

  @doc """
  Converts a UTC DateTime to the specified timezone.

  Returns `{:ok, shifted_datetime}` or `{:error, :invalid_timezone}`.

  ## Examples

      iex> {:ok, dt, _} = DateTime.from_iso8601("2025-06-15T18:00:00Z")
      iex> Zeny.Timezone.to_timezone(dt, "Europe/Madrid")
      {:ok, %DateTime{hour: 20, ...}}

  Requirements: 63.4, 63.5
  """
  @spec to_timezone(DateTime.t(), String.t()) :: {:ok, DateTime.t()} | {:error, :invalid_timezone}
  def to_timezone(%DateTime{} = utc_datetime, timezone) when is_binary(timezone) do
    case DateTime.shift_zone(utc_datetime, timezone) do
      {:ok, _shifted} = result -> result
      {:error, :time_zone_not_found} -> {:error, :invalid_timezone}
      {:error, :utc_only_time_zone_database} -> {:error, :invalid_timezone}
    end
  end

  def to_timezone(_, _), do: {:error, :invalid_timezone}

  @doc """
  Converts a local DateTime (with timezone info) to UTC for storage.

  Accepts a DateTime that already has timezone information, or a NaiveDateTime
  with a timezone string, and returns the equivalent UTC DateTime.

  Requirements: 63.1, 63.3
  """
  @spec to_utc(DateTime.t()) :: {:ok, DateTime.t()} | {:error, :invalid_timezone}
  def to_utc(%DateTime{time_zone: "Etc/UTC"} = dt), do: {:ok, dt}

  def to_utc(%DateTime{} = dt) do
    case DateTime.shift_zone(dt, "Etc/UTC") do
      {:ok, _utc} = result -> result
      {:error, _} -> {:error, :invalid_timezone}
    end
  end

  @doc """
  Converts a NaiveDateTime in a given timezone to UTC DateTime.

  Useful when receiving user input as a naive datetime with a separate
  timezone field.

  Requirements: 63.3
  """
  @spec naive_to_utc(NaiveDateTime.t(), String.t()) ::
          {:ok, DateTime.t()} | {:error, :invalid_timezone}
  def naive_to_utc(%NaiveDateTime{} = naive, timezone) when is_binary(timezone) do
    case DateTime.from_naive(naive, timezone) do
      {:ok, dt} -> to_utc(dt)
      {:ambiguous, dt1, _dt2} -> to_utc(dt1)
      {:gap, _dt1, dt2} -> to_utc(dt2)
      {:error, :time_zone_not_found} -> {:error, :invalid_timezone}
      {:error, :utc_only_time_zone_database} -> {:error, :invalid_timezone}
    end
  end

  def naive_to_utc(_, _), do: {:error, :invalid_timezone}

  @doc """
  Formats a UTC DateTime to ISO 8601 string with timezone offset.

  If a target timezone is provided, the datetime is first converted to that
  timezone before formatting. Otherwise, returns the UTC representation with
  the "Z" suffix.

  Requirements: 63.4
  """
  @spec to_iso8601(DateTime.t(), String.t() | nil) :: {:ok, String.t()} | {:error, :invalid_timezone}
  def to_iso8601(%DateTime{} = dt, nil), do: {:ok, DateTime.to_iso8601(dt)}
  def to_iso8601(%DateTime{} = dt, "Etc/UTC"), do: {:ok, DateTime.to_iso8601(dt)}

  def to_iso8601(%DateTime{} = dt, timezone) when is_binary(timezone) do
    case to_timezone(dt, timezone) do
      {:ok, shifted} -> {:ok, DateTime.to_iso8601(shifted)}
      error -> error
    end
  end

  @doc """
  Validates that a timezone string is a valid IANA timezone identifier.

  Requirements: 63.2
  """
  @spec valid_timezone?(String.t()) :: boolean()
  def valid_timezone?(timezone) when is_binary(timezone) do
    case DateTime.shift_zone(DateTime.utc_now(), timezone) do
      {:ok, _} -> true
      {:error, _} -> false
    end
  end

  def valid_timezone?(_), do: false

  @doc """
  Validates that two DateTimes are in the same timezone.

  Used to ensure event start and end times share the same timezone
  when provided with timezone information.

  Requirements: 63.6
  """
  @spec same_timezone?(DateTime.t(), DateTime.t()) :: boolean()
  def same_timezone?(%DateTime{time_zone: tz1}, %DateTime{time_zone: tz2}), do: tz1 == tz2
  def same_timezone?(_, _), do: false

  @doc """
  Returns a DateTime representing the event time in its local timezone.

  Given a UTC datetime and the event's timezone, returns the local representation.
  This is the primary function used by API responses to include timezone-aware times.

  Requirements: 63.4, 63.5
  """
  @spec event_local_time(DateTime.t(), String.t()) ::
          {:ok, DateTime.t()} | {:error, :invalid_timezone}
  def event_local_time(%DateTime{} = utc_dt, timezone) do
    to_timezone(utc_dt, timezone)
  end
end
