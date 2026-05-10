defmodule Zeny.TimezoneTest do
  use ExUnit.Case, async: true

  alias Zeny.Timezone

  @moduledoc """
  Unit tests for timezone handling.

  Requirements: 63.1, 63.2, 63.3, 63.4
  """

  # ---------------------------------------------------------------------------
  # UTC storage verification (Requirement 63.1)
  # ---------------------------------------------------------------------------

  describe "to_utc/1" do
    test "UTC datetime passes through unchanged" do
      {:ok, dt, _} = DateTime.from_iso8601("2025-06-15T18:00:00Z")
      assert {:ok, ^dt} = Timezone.to_utc(dt)
    end

    test "non-UTC datetime is converted to UTC" do
      # Create a datetime in Europe/Madrid (UTC+2 in summer)
      {:ok, naive} = NaiveDateTime.new(2025, 6, 15, 20, 0, 0)
      {:ok, madrid_dt} = DateTime.from_naive(naive, "Europe/Madrid")

      {:ok, utc_dt} = Timezone.to_utc(madrid_dt)

      assert utc_dt.time_zone == "Etc/UTC"
      # 20:00 Madrid (CEST, UTC+2) = 18:00 UTC
      assert utc_dt.hour == 18
      assert utc_dt.minute == 0
    end
  end

  describe "naive_to_utc/2" do
    test "converts naive datetime with timezone to UTC" do
      {:ok, naive} = NaiveDateTime.new(2025, 6, 15, 20, 0, 0)

      {:ok, utc_dt} = Timezone.naive_to_utc(naive, "Europe/Madrid")

      assert utc_dt.time_zone == "Etc/UTC"
      assert utc_dt.hour == 18
    end

    test "returns error for invalid timezone" do
      {:ok, naive} = NaiveDateTime.new(2025, 6, 15, 20, 0, 0)

      assert {:error, :invalid_timezone} = Timezone.naive_to_utc(naive, "Invalid/Zone")
    end
  end

  # ---------------------------------------------------------------------------
  # Timezone conversion (Requirement 63.2, 63.3)
  # ---------------------------------------------------------------------------

  describe "to_timezone/2" do
    test "converts UTC to specified timezone" do
      {:ok, dt, _} = DateTime.from_iso8601("2025-06-15T18:00:00Z")

      {:ok, madrid_dt} = Timezone.to_timezone(dt, "Europe/Madrid")

      assert madrid_dt.time_zone == "Europe/Madrid"
      # UTC 18:00 = Madrid 20:00 (CEST, UTC+2)
      assert madrid_dt.hour == 20
    end

    test "converts UTC to US Eastern timezone" do
      {:ok, dt, _} = DateTime.from_iso8601("2025-06-15T18:00:00Z")

      {:ok, eastern_dt} = Timezone.to_timezone(dt, "America/New_York")

      assert eastern_dt.time_zone == "America/New_York"
      # UTC 18:00 = Eastern 14:00 (EDT, UTC-4)
      assert eastern_dt.hour == 14
    end

    test "returns error for invalid timezone" do
      {:ok, dt, _} = DateTime.from_iso8601("2025-06-15T18:00:00Z")

      assert {:error, :invalid_timezone} = Timezone.to_timezone(dt, "Not/A/Timezone")
    end

    test "returns error for empty timezone" do
      {:ok, dt, _} = DateTime.from_iso8601("2025-06-15T18:00:00Z")

      assert {:error, :invalid_timezone} = Timezone.to_timezone(dt, "")
    end
  end

  # ---------------------------------------------------------------------------
  # ISO 8601 formatting (Requirement 63.4)
  # ---------------------------------------------------------------------------

  describe "to_iso8601/2" do
    test "formats UTC datetime as ISO 8601 with Z suffix" do
      {:ok, dt, _} = DateTime.from_iso8601("2025-06-15T18:00:00Z")

      {:ok, formatted} = Timezone.to_iso8601(dt, nil)

      assert formatted == "2025-06-15T18:00:00Z"
    end

    test "formats datetime in specified timezone with offset" do
      {:ok, dt, _} = DateTime.from_iso8601("2025-06-15T18:00:00Z")

      {:ok, formatted} = Timezone.to_iso8601(dt, "Europe/Madrid")

      # Should show 20:00 with +02:00 offset (CEST)
      assert formatted =~ "2025-06-15T20:00:00+02:00"
    end

    test "returns error for invalid timezone" do
      {:ok, dt, _} = DateTime.from_iso8601("2025-06-15T18:00:00Z")

      assert {:error, :invalid_timezone} = Timezone.to_iso8601(dt, "Invalid/Zone")
    end
  end

  # ---------------------------------------------------------------------------
  # Timezone validation (Requirement 63.2)
  # ---------------------------------------------------------------------------

  describe "valid_timezone?/1" do
    test "returns true for valid IANA timezones" do
      assert Timezone.valid_timezone?("Europe/Madrid")
      assert Timezone.valid_timezone?("America/New_York")
      assert Timezone.valid_timezone?("Asia/Tokyo")
      assert Timezone.valid_timezone?("Etc/UTC")
    end

    test "returns false for invalid timezone strings" do
      refute Timezone.valid_timezone?("Invalid/Zone")
      refute Timezone.valid_timezone?("")
      refute Timezone.valid_timezone?("Not_A_Timezone")
    end

    test "returns false for non-string input" do
      refute Timezone.valid_timezone?(nil)
      refute Timezone.valid_timezone?(123)
    end
  end

  # ---------------------------------------------------------------------------
  # Same timezone validation (Requirement 63.6)
  # ---------------------------------------------------------------------------

  describe "same_timezone?/2" do
    test "returns true when both datetimes have the same timezone" do
      {:ok, dt1, _} = DateTime.from_iso8601("2025-06-15T18:00:00Z")
      {:ok, dt2, _} = DateTime.from_iso8601("2025-06-15T20:00:00Z")

      assert Timezone.same_timezone?(dt1, dt2)
    end

    test "returns false when datetimes have different timezones" do
      {:ok, dt1, _} = DateTime.from_iso8601("2025-06-15T18:00:00Z")
      {:ok, naive} = NaiveDateTime.new(2025, 6, 15, 20, 0, 0)
      {:ok, dt2} = DateTime.from_naive(naive, "Europe/Madrid")

      refute Timezone.same_timezone?(dt1, dt2)
    end
  end

  # ---------------------------------------------------------------------------
  # Event local time (Requirement 63.5)
  # ---------------------------------------------------------------------------

  describe "event_local_time/2" do
    test "returns event time in its local timezone" do
      {:ok, utc_dt, _} = DateTime.from_iso8601("2025-06-15T18:00:00Z")

      {:ok, local_dt} = Timezone.event_local_time(utc_dt, "Europe/Madrid")

      assert local_dt.hour == 20
      assert local_dt.time_zone == "Europe/Madrid"
    end
  end
end
