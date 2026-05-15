/**
 * Inline script that runs before React hydrates to prevent FOUC.
 * Reads the stored theme from localStorage and applies the correct class
 * to <html> immediately.
 */
export function ThemeScript() {
  const script = `(function(){try{var t=localStorage.getItem('zeny-theme')||'dark';var r=t;if(t==='system'){r=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.classList.remove('dark','light');document.documentElement.classList.add(r);}catch(e){document.documentElement.classList.add('dark');}})();`;

  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
