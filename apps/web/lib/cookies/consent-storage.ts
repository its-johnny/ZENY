export type CookieConsentChoice = 'accepted' | 'essential-only';

const STORAGE_KEY = 'zeny_cookie_consent';

export function getCookieConsent(): CookieConsentChoice | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const value = localStorage.getItem(STORAGE_KEY);
  if (value === 'accepted' || value === 'essential-only') {
    return value;
  }
  return null;
}

export function setCookieConsent(choice: CookieConsentChoice): void {
  localStorage.setItem(STORAGE_KEY, choice);
}
