import '@testing-library/jest-dom';

// ---------------------------------------------------------------------------
// Global mock for next-intl (ESM module that Jest cannot transform)
// ---------------------------------------------------------------------------
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) => {
    if (values) {
      return `${key}: ${JSON.stringify(values)}`;
    }
    return key;
  },
  useLocale: () => 'en',
  useMessages: () => ({}),
  useNow: () => new Date(),
  useTimeZone: () => 'UTC',
  useFormatter: () => ({
    dateTime: (date: Date) => date.toISOString(),
    number: (n: number) => String(n),
    relativeTime: (date: Date) => date.toISOString(),
  }),
  NextIntlClientProvider: ({ children }: { children: React.ReactNode }) => children,
}));
