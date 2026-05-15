'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@zeny/ui';
import { CompanyForm } from '@/components/features/companies/company-form';

export default function NewCompanyPage() {
  const t = useTranslations('companies');
  const router = useRouter();

  return (
    <div className="max-w-xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t('createCompany')}</h1>
        <p className="mt-1 text-sm text-foreground-secondary">
          {t('setUpNewCompany')}
        </p>
      </div>

      <Card className="bg-background-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">{t('companyDetails')}</CardTitle>
        </CardHeader>
        <CardContent>
          <CompanyForm onSuccess={(id) => router.push(`/companies/${id}`)} />
        </CardContent>
      </Card>
    </div>
  );
}
