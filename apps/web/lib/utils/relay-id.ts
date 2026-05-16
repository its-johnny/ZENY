/**
 * Extracts the raw UUID from a Relay Global ID.
 *
 * Relay Global IDs are base64-encoded strings in the format "Type:uuid".
 * This function decodes them and returns just the UUID portion.
 * If the input is already a raw UUID, it's returned unchanged.
 *
 * Example:
 *   "RXZlbnQ6MTBmMjYzMzMtZmMwYi00ZWYwLWFhMTYtOTQzYjVjYzg4ZTI5"
 *   → "10f26333-fc0b-4ef0-aa16-943b5cc88e29"
 */
export function fromRelayId(globalId: string): string {
  try {
    const decoded = atob(globalId);
    const parts = decoded.split(':');
    if (parts.length === 2 && parts[1].includes('-')) {
      return parts[1];
    }
  } catch {
    // Not a valid base64 string — return as-is
  }
  return globalId;
}
