'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { CURRENT_USER_QUERY } from '@zeny/api-client';
import { Button, Card, CardContent } from '@zeny/ui';

interface CompanyRole {
  role: string;
  company: {
    id: string;
    name: string;
    logoUrl: string | null;
  };
}

interface CurrentUser {
  companyRoles: CompanyRole[];
}

export default function CompaniesPage() {
  const t = useTranslations('companies');
  const { data, loading, error } = useQuery<{ currentUser: CurrentUser }>(CURRENT_USER_QUERY);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data?.currentUser) {
    return (
      <p className="text-sm text-destructive">{t('companiesLoadFailed')}</p>
    );
  }

  const companies = data.currentUser.companyRoles;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            {t('subtitle')}
          </p>
        </div>
        <Button asChild>
          <Link href="/companies/new">{t('newCompany')}</Link>
        </Button>
      </div>

      {companies.length === 0 ? (
        <Card className="bg-background-card border-border">
          <CardContent className="py-12 text-center">
            <p className="text-sm text-foreground-secondary">
              {t('noCompanies')}
            </p>
            <Button asChild className="mt-4">
              <Link href="/companies/new">{t('createFirstCompany')}</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {companies.map(({ role, company }: CompanyRole) => {
            const initial = company.name.charAt(0).toUpperCase();

            return (
              <Link key={company.id} href={`/companies/${company.id}`}>
                <Card className="bg-background-card border-border transition-colors hover:border-primary/50 cursor-pointer">
                  <CardContent className="flex items-center gap-4 py-4">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                      {company.logoUrl ? (
                        <Image
                          src={company.logoUrl}
                          alt={`${company.name} logo`}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-muted-foreground">
                          {initial}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{company.name}</p>
                      <p className="text-xs text-foreground-secondary capitalize">
                        {role.toLowerCase().replace('_', ' ')}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
