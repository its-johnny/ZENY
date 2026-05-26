import enMessages from '../messages/en.json';

type MessageTree = Record<string, unknown>;

function resolveMessage(namespace: string | undefined, key: string): string {
  let scope: MessageTree = enMessages as MessageTree;

  if (namespace) {
    for (const part of namespace.split('.')) {
      const next = scope[part];
      if (!next || typeof next !== 'object') {
        return key;
      }
      scope = next as MessageTree;
    }
  }

  const value = scope[key];
  return typeof value === 'string' ? value : key;
}

export function useTranslations(namespace?: string) {
  return (key: string, values?: Record<string, string>) => {
    let message = resolveMessage(namespace, key);
    if (values) {
      for (const [token, replacement] of Object.entries(values)) {
        message = message.replace(`{${token}}`, replacement);
      }
    }
    return message;
  };
}

export function useLocale() {
  return 'en';
}

export function NextIntlClientProvider({ children }: { children: React.ReactNode }) {
  return children;
}
