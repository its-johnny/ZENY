import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/lib/auth/token-store';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from './index';

/**
 * Syncs i18next language with the user's language preference from the API.
 *
 * On mount (when authenticated):
 * - Reads user's language preference from their profile
 * - If it differs from the current i18next language, switches to it
 *
 * When the user changes language:
 * - Updates i18next immediately
 * - Optionally syncs the preference back to the API
 *
 * Note: The actual GraphQL query/mutation for user profile language
 * will be wired once @zeny/api-client exposes the useLocale() hook.
 * For now, this provides the local switching mechanism.
 */
export function useLocaleSync() {
  const { i18n } = useTranslation();
  const { accessToken } = useAuthStore();

  useEffect(() => {
    if (!accessToken) return;

    // TODO: Fetch user language preference from API via @zeny/api-client
    // and call i18n.changeLanguage(userPreference) if it differs.
    // Example:
    // const userLang = await fetchUserProfile().language;
    // if (userLang && userLang !== i18n.language) {
    //   i18n.changeLanguage(userLang);
    // }
  }, [accessToken, i18n]);

  const changeLanguage = async (lang: SupportedLanguage) => {
    if (!SUPPORTED_LANGUAGES.includes(lang)) return;
    await i18n.changeLanguage(lang);

    // TODO: Sync language preference to API via @zeny/api-client
    // if (accessToken) {
    //   await updateUserLanguage(lang);
    // }
  };

  return {
    currentLanguage: i18n.language as SupportedLanguage,
    changeLanguage,
    supportedLanguages: SUPPORTED_LANGUAGES,
  };
}
