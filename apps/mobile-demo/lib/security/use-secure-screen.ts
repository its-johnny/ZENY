import { useEffect } from 'react';
import * as ScreenCapture from 'expo-screen-capture';

/**
 * Blocks screenshots and screen recordings while a sensitive screen is mounted.
 * The key lets several protected screens coexist without re-enabling capture too early.
 */
export function useSecureScreen(key = 'zeny-sensitive-screen'): void {
  useEffect(() => {
    void ScreenCapture.preventScreenCaptureAsync(key).catch(() => undefined);

    return () => {
      void ScreenCapture.allowScreenCaptureAsync(key).catch(() => undefined);
    };
  }, [key]);
}
