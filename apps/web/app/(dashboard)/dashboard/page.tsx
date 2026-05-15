'use client';

import { useTranslations } from 'next-intl';

export default function DashboardPage() {
  const t = useTranslations('dashboard');

  return (
    <div id="main-content">
      <h1 className="text-2xl font-bold text-foreground">{t('myEvents')}</h1>
      <p className="mt-2 text-foreground-secondary">{t('welcomeMessage')}</p>
    </div>
  );
}
