'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle, Button } from '@zeny/ui';
import { EventForm } from '@/components/features/events/event-form';

export default function NewEventPage() {
  const t = useTranslations('events');
  const router = useRouter();
  const searchParams = useSearchParams();
  const companyId = searchParams.get('companyId') ?? '';

  if (!companyId) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-foreground">{t('createEvent')}</h1>
        <p className="text-sm text-destructive">
          {t('noCompanySelected')}
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/manage/events">{t('backToEvents')}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('createEvent')}</h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            {t('setUpNewEvent')}
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/manage/events">{t('backToEvents')}</Link>
        </Button>
      </div>

      <Card className="bg-background-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">{t('details')}</CardTitle>
        </CardHeader>
        <CardContent>
          <EventForm
            companyId={companyId}
            onSuccess={(id) => router.push(`/manage/events/${id}`)}
          />
        </CardContent>
      </Card>
    </div>
  );
}
