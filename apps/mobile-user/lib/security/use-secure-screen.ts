import { useEffect } from 'react';
import * as ScreenCapture from 'expo-screen-capture';

/**
 * Blocks screenshots and screen recordings while a sensitive QR screen is mounted.
 * Expo keys prevent one protected screen from re-enabling capture for another.
 */
export function useSecureScreen(key = 'zeny-sensitive-screen'): void {
  useEffect(() => {
    void ScreenCapture.preventScreenCaptureAsync(key).catch(() => undefined);

    return () => {
      void ScreenCapture.allowScreenCaptureAsync(key).catch(() => undefined);
    };
  }, [key]);
}
