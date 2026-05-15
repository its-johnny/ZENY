import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@zeny/ui';

export default async function NotFound() {
  const t = await getTranslations('errors');

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-primary">404</h1>
        <h2 className="mt-2 text-2xl font-semibold text-foreground">{t('notFound')}</h2>
        <p className="mt-2 text-foreground-secondary">{t('notFoundMessage')}</p>
      </div>
      <Button asChild>
        <Link href="/dashboard">{t('backToDashboard')}</Link>
      </Button>
    </main>
  );
}
