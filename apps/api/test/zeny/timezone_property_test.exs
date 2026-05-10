defmodule Zeny.TimezonePropertyTest do
  use ExUnit.Case, async: true
  use ExUnitProperties

  alias Zeny.Timezone

  @moduledoc """
  Property-based tests for timezone handling.

  Property 38: Timestamps are stored in UTC.
  **Validates: Requirements 63.1**
  """

  # ---------------------------------------------------------------------------
  # Generators
  # ---------------------------------------------------------------------------

  # Generate valid IANA timezone identifiers from a representative set
  defp timezone_gen do
    member_of([
      "Europe/Madrid",
      "Europe/London",
      "Europe/Berlin",
      "Europe/Paris",
      "America/New_York",
      "America/Chicago",
      "America/Los_Angeles",
      "America/Sao_Paulo",
      "Asia/Tokyo",
      "Asia/Shanghai",
      "Asia/Kolkata",
      "Australia/Sydney",
      "Pacific/Auckland",
      "Etc/UTC"
    ])
  end

  # Generate a valid NaiveDateTime (avoiding DST edge cases by using mid-day hours)
  defp naive_datetime_gen do
    gen all(
          year <- integer(2020..2030),
          month <- integer(1..12),
          day <- integer(1..28),
          hour <- integer(6..20),
          minute <- integer(0..59),
          second <- integer(0..59)
        ) do
      {:ok, naive} = NaiveDateTime.new(year, month, day, hour, minute, second)
      naive
    end
  end

  # ---------------------------------------------------------------------------
  # Property 38: Timestamps are stored in UTC
  # ---------------------------------------------------------------------------

  @tag :property
  property "Property 38: converting any timezone datetime to UTC always produces UTC timezone" do
    check all(
            naive <- naive_datetime_gen(),
            tz <- timezone_gen(),
            max_runs: 50
          ) do
      case Timezone.naive_to_utc(naive, tz) do
        {:ok, utc_dt} ->
          # The result must always be in UTC
          assert utc_dt.time_zone == "Etc/UTC"
          assert utc_dt.utc_offset == 0
          assert utc_dt.std_offset == 0

        {:error, :invalid_timezone} ->
          # This should not happen with our valid timezone generator
          flunk("Valid timezone #{tz} was rejected")
      end
    end
  end

  @tag :property
  property "Property 38: round-trip conversion preserves the instant in time" do
    check all(
            naive <- naive_datetime_gen(),
            tz <- timezone_gen(),
            max_runs: 50
          ) do
      case Timezone.naive_to_utc(naive, tz) do
        {:ok, utc_dt} ->
          # Converting back to the original timezone should give us the same wall clock time
          {:ok, back} = Timezone.to_timezone(utc_dt, tz)

          assert back.year == naive.year
          assert back.month == naive.month
          assert back.day == naive.day
          assert back.hour == naive.hour
          assert back.minute == naive.minute
          assert back.second == naive.second

        {:error, :invalid_timezone} ->
          flunk("Valid timezone #{tz} was rejected")
      end
    end
  end

  @tag :property
  property "Property 38: UTC datetimes pass through to_utc unchanged" do
    check all(
            naive <- naive_datetime_gen(),
            max_runs: 50
          ) do
      {:ok, utc_dt} = DateTime.from_naive(naive, "Etc/UTC")
      {:ok, result} = Timezone.to_utc(utc_dt)

      assert DateTime.compare(result, utc_dt) == :eq
      assert result.time_zone == "Etc/UTC"
    end
  end

  @tag :property
  property "Property 38: ISO 8601 output always includes timezone information" do
    check all(
            naive <- naive_datetime_gen(),
            tz <- timezone_gen(),
            max_runs: 50
          ) do
      {:ok, utc_dt} = DateTime.from_naive(naive, "Etc/UTC")

      {:ok, iso_string} = Timezone.to_iso8601(utc_dt, tz)

      # ISO 8601 with timezone must end with Z or +/-HH:MM offset
      assert iso_string =~ ~r/Z$|[+-]\d{2}:\d{2}$/
    end
  end
end
