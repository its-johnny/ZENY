'use client';

import { useTranslations } from 'next-intl';
import { AlertCircle, RefreshCw, X, WifiOff } from 'lucide-react';
import { Button } from '@zeny/ui';

interface ErrorDisplayProps {
  error: Error | { message: string } | null;
  onRetry?: () => void;
  onDismiss?: () => void;
  /** When true, shows a network-specific error message with connection icon */
  isNetworkError?: boolean;
}

export function ErrorDisplay({
  error,
  onRetry,
  onDismiss,
  isNetworkError = false,
}: Readonly<ErrorDisplayProps>) {
  const t = useTranslations('common');

  if (!error) return null;

  const Icon = isNetworkError ? WifiOff : AlertCircle;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="rounded-lg border border-destructive/30 bg-destructive/5 p-4"
    >
      <div className="flex items-start gap-3">
        <Icon
          className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-destructive">
            {t('error')}
          </p>
          <p className="mt-1 text-sm text-foreground-secondary">
            {error.message}
          </p>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="flex-shrink-0 rounded-md p-1 text-foreground-secondary hover:text-foreground hover:bg-background-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('cancel')}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      {onRetry && (
        <div className="mt-3 ml-8">
          <Button
            size="sm"
            variant="outline"
            onClick={onRetry}
            aria-label={t('retry')}
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            {t('retry')}
          </Button>
        </div>
      )}
    </div>
  );
}
