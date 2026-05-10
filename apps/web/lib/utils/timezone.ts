/**
 * Timezone utilities for the ZENY web platform.
 *
 * All timestamps from the API are in ISO 8601 UTC format.
 * These utilities convert them to the user's local timezone for display.
 *
 * Requirements: 63.4, 63.5
 */

/**
 * Returns the user's local IANA timezone identifier.
 * Falls back to "Europe/Madrid" if detection fails.
 */
export function getUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "Europe/Madrid";
  }
}

/**
 * Formats a UTC ISO 8601 timestamp to the user's local timezone.
 *
 * @param isoString - ISO 8601 UTC timestamp from the API (e.g., "2025-06-15T18:00:00Z")
 * @param options - Intl.DateTimeFormat options for customizing output
 * @param timezone - Target timezone (defaults to user's local timezone)
 * @returns Formatted date/time string in the target timezone
 */
export function formatLocalDateTime(
  isoString: string,
  options?: Intl.DateTimeFormatOptions,
  timezone?: string
): string {
  const date = new Date(isoString);
  const tz = timezone ?? getUserTimezone();

  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: tz,
    timeZoneName: "short",
    ...options,
  };

  return new Intl.DateTimeFormat("es-ES", defaultOptions).format(date);
}

/**
 * Formats a UTC ISO 8601 timestamp to a short date format in the user's local timezone.
 *
 * @param isoString - ISO 8601 UTC timestamp
 * @param timezone - Target timezone (defaults to user's local timezone)
 * @returns Short formatted date string (e.g., "15 jun 2025")
 */
export function formatLocalDate(
  isoString: string,
  timezone?: string
): string {
  return formatLocalDateTime(isoString, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: undefined,
    minute: undefined,
    timeZoneName: undefined,
  }, timezone);
}

/**
 * Formats a UTC ISO 8601 timestamp to time-only format in the user's local timezone.
 *
 * @param isoString - ISO 8601 UTC timestamp
 * @param timezone - Target timezone (defaults to user's local timezone)
 * @returns Time string with timezone abbreviation (e.g., "20:00 CEST")
 */
export function formatLocalTime(
  isoString: string,
  timezone?: string
): string {
  return formatLocalDateTime(isoString, {
    year: undefined,
    month: undefined,
    day: undefined,
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }, timezone);
}

/**
 * Formats an event's start and end times with timezone information.
 *
 * Shows the event in its own timezone (from the event's timezone field),
 * and optionally shows the user's local time if different.
 *
 * @param startIso - Event start time in ISO 8601 UTC
 * @param endIso - Event end time in ISO 8601 UTC
 * @param eventTimezone - The event's IANA timezone (e.g., "Europe/Madrid")
 * @returns Object with formatted event times and timezone info
 */
export function formatEventTimes(
  startIso: string,
  endIso: string,
  eventTimezone: string
): {
  startLocal: string;
  endLocal: string;
  timezone: string;
  userTimezone: string;
  startUserLocal: string | null;
  endUserLocal: string | null;
} {
  const userTz = getUserTimezone();
  const showUserLocal = userTz !== eventTimezone;

  return {
    startLocal: formatLocalDateTime(startIso, undefined, eventTimezone),
    endLocal: formatLocalDateTime(endIso, undefined, eventTimezone),
    timezone: eventTimezone,
    userTimezone: userTz,
    startUserLocal: showUserLocal ? formatLocalDateTime(startIso, undefined, userTz) : null,
    endUserLocal: showUserLocal ? formatLocalDateTime(endIso, undefined, userTz) : null,
  };
}

/**
 * Returns the UTC offset string for a timezone at a given date.
 *
 * @param timezone - IANA timezone identifier
 * @param date - Date to check offset for (defaults to now)
 * @returns Offset string like "+02:00" or "-05:00"
 */
export function getTimezoneOffset(timezone: string, date?: Date): string {
  const d = date ?? new Date();
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    timeZoneName: "longOffset",
  });

  const parts = formatter.formatToParts(d);
  const offsetPart = parts.find((p) => p.type === "timeZoneName");

  if (!offsetPart) return "+00:00";

  // Extract offset from "GMT+02:00" format
  const match = offsetPart.value.match(/GMT([+-]\d{2}:\d{2})/);
  return match ? match[1] : "+00:00";
}
