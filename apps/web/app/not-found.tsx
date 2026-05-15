import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Home } from 'lucide-react';

export default function NotFound() {
  const t = useTranslations('errors');

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center">
      <div className="space-y-1">
        <p className="text-7xl font-bold text-primary">404</p>
        <h1 className="text-2xl font-bold text-foreground">{t('notFound')}</h1>
      </div>
      <p className="text-muted-foreground max-w-md">
        {t('pageNotFoundMessage')}
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <Home className="h-4 w-4" aria-hidden="true" />
        {t('goHome')}
      </Link>
    </div>
  );
}
