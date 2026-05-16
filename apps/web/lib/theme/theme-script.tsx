/**
 * Inline script that runs before React hydrates to prevent FOUC.
 * Reads the stored theme from localStorage and applies the correct class
 * to <html> immediately.
 *
 * Next.js 16 / React 19 requires raw <script> in document head to be served
 * via dangerouslySetInnerHTML on a JSX element rendered server-side. Using
 * Script with strategy="beforeInteractive" doesn't work in app router head.
 */
const themeScript = `(function(){try{var t=localStorage.getItem('zeny-theme')||'dark';var r=t;if(t==='system'){r=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.classList.remove('dark','light');document.documentElement.classList.add(r);}catch(e){document.documentElement.classList.add('dark');}})();`;

export function ThemeScript() {
  // eslint-disable-next-line @next/next/no-sync-scripts
  return (
    <script
      // suppressHydrationWarning prevents React from warning about the
      // bootstrap script being executed before hydration.
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: themeScript }}
    />
  );
}
