'use client';

import { useState, useEffect } from 'react';

/**
 * Detects when a loading state persists beyond a timeout threshold.
 * Returns true when loading has exceeded the timeout duration.
 *
 * @param loading - Whether the operation is currently loading
 * @param timeout - Timeout duration in milliseconds (default: 30000ms / 30s)
 * @returns Whether the loading state has timed out
 */
export function useLoadingTimeout(
  loading: boolean,
  timeout: number = 30000,
): boolean {
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!loading) {
      setTimedOut(false);
      return;
    }

    const timer = setTimeout(() => setTimedOut(true), timeout);
    return () => clearTimeout(timer);
  }, [loading, timeout]);

  return timedOut;
}
