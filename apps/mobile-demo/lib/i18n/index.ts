import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';

import es from './es.json';
import en from './en.json';

const SUPPORTED_LANGUAGES = ['es', 'en'] as const;

function getDeviceLanguage(): (typeof SUPPORTED_LANGUAGES)[number] {
  const locales = getLocales();
  const deviceLang = locales[0]?.languageCode ?? 'es';
  if ((SUPPORTED_LANGUAGES as readonly string[]).includes(deviceLang)) {
    return deviceLang as (typeof SUPPORTED_LANGUAGES)[number];
  }
  return 'es';
}

i18n.use(initReactI18next).init({
  resources: {
    es: { translation: es },
    en: { translation: en },
  },
  lng: getDeviceLanguage(),
  fallbackLng: 'es',
  supportedLngs: [...SUPPORTED_LANGUAGES],
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export default i18n;
