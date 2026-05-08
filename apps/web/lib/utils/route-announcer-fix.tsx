'use client';

import { useEffect } from 'react';

/**
 * Next.js 14 injects a `<div role="alert" id="__next-route-announcer__">`
 * into the DOM. In App Router this element is always present but empty,
 * which causes Playwright's strict-mode `getByRole('alert')` to resolve
 * to multiple elements when the login/register forms also render a
 * `role="alert"` error message.
 *
 * This component uses a MutationObserver to continuously strip the `role`
 * attribute from the announcer while preserving `aria-live="assertive"` so
 * screen readers still receive route-change announcements.
 */
export function RouteAnnouncerFix() {
  useEffect(() => {
    function stripRole() {
      const announcer = document.getElementById('__next-route-announcer__');
      if (announcer?.getAttribute('role') === 'alert') {
        announcer.removeAttribute('role');
      }
    }

    // Run immediately on mount
    stripRole();

    // Watch for Next.js re-adding the attribute on route changes
    const observer = new MutationObserver(stripRole);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });

    return () => observer.disconnect();
  }, []);

  return null;
}
