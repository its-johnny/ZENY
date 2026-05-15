'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@zeny/ui';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Global error boundary for the backoffice app.
 * Prevents white screens on unhandled errors.
 */
export default function GlobalError({ error, reset }: ErrorProps) {
  const t = useTranslations('errors');
  const tc = useTranslations('common');

  useEffect(() => {
    console.error('[Backoffice] Unhandled error:', error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-destructive">{t('somethingWentWrong')}</h1>
        <p className="mt-2 text-foreground-secondary">{t('unexpectedError')}</p>
        {error.digest && (
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {t('errorId', { id: error.digest })}
          </p>
        )}
      </div>
      <Button onClick={reset}>{tc('tryAgain')}</Button>
    </main>
  );
}
