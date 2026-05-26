/**
 * Benign fetch/abort rejections common in local Next.js dev (API cold start,
 * health-check timeouts, navigation aborts). Suppresses console noise only.
 */
export function isBenignLocalDevRejection(reason: unknown): boolean {
  if (!reason) {
    return false;
  }

  if (typeof reason === 'string') {
    const normalized = reason.toLowerCase();
    return normalized === 'timeout' || normalized.includes('aborted');
  }

  if (typeof reason !== 'object') {
    return false;
  }

  const name = 'name' in reason && typeof reason.name === 'string' ? reason.name : '';
  const message =
    'message' in reason && typeof reason.message === 'string' ? reason.message : '';

  const normalizedMessage = message.toLowerCase();

  return (
    name === 'AbortError' ||
    normalizedMessage === 'timeout' ||
    normalizedMessage.includes('user aborted') ||
    normalizedMessage.includes('aborted') ||
    normalizedMessage.includes('tiempo de espera') ||
    normalizedMessage.includes('failed to fetch') ||
    normalizedMessage.includes('networkerror') ||
    normalizedMessage.includes('network error')
  );
}
