import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocaleSync } from '@/lib/i18n/use-locale-sync';
import type { SupportedLanguage } from '@/lib/i18n';

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  es: 'Español',
  en: 'English',
};

export function LanguageSwitcher() {
  const { currentLanguage, changeLanguage, supportedLanguages } =
    useLocaleSync();

  return (
    <View style={styles.container}>
      {supportedLanguages.map((lang) => (
        <Pressable
          key={lang}
          style={[
            styles.button,
            currentLanguage === lang && styles.buttonActive,
          ]}
          onPress={() => changeLanguage(lang)}
          accessibilityRole="button"
          accessibilityState={{ selected: currentLanguage === lang }}
          accessibilityLabel={`Switch language to ${LANGUAGE_LABELS[lang]}`}
        >
          <Text
            style={[
              styles.label,
              currentLanguage === lang && styles.labelActive,
            ]}
          >
            {LANGUAGE_LABELS[lang]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#f5f5f5',
  },
  buttonActive: {
    backgroundColor: '#1a1a2e',
    borderColor: '#1a1a2e',
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  labelActive: {
    color: '#fff',
  },
});
