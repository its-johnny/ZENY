'use client';

import Link from 'next/link';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { COMPANY_WITH_MANAGERS_QUERY, CURRENT_USER_QUERY } from '@zeny/api-client';
import { Card, CardContent, CardHeader, CardTitle, Button } from '@zeny/ui';
import { CompanyForm } from '@/components/features/companies/company-form';
import { LogoUpload } from '@/components/features/companies/logo-upload';
import { InviteManagerForm } from '@/components/features/companies/invite-manager-form';
import { ManagersList } from '@/components/features/companies/managers-list';

interface Manager {
  id: string;
  email: string;
  username: string;
  avatarUrl: string | null;
  role: string;
}

interface Company {
  id: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  contactEmail: string;
  website: string | null;
  managers: Manager[];
}

interface CompanyDetailPageProps {
  params: { id: string };
}

export default function CompanyDetailPage({ params }: CompanyDetailPageProps) {
  const t = useTranslations('companies');
  const { id } = params;

  const { data: companyData, loading: companyLoading, error: companyError } = useQuery<{
    company: Company;
  }>(COMPANY_WITH_MANAGERS_QUERY, { variables: { id } });

  const { data: userData } = useQuery<{ currentUser: { id: string } }>(CURRENT_USER_QUERY);

  if (companyLoading) {
    return (
      <div className="max-w-2xl space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="h-32 w-full animate-pulse rounded-lg bg-muted" />
        <div className="h-64 w-full animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (companyError || !companyData?.company) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-destructive">
          {t('companyLoadFailed')}
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/companies">{t('backToCompanies')}</Link>
        </Button>
      </div>
    );
  }

  const company = companyData.company;
  const currentUserId = userData?.currentUser?.id ?? '';

  return (
    <div className="max-w-2xl space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{company.name}</h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            {t('manageCompanyDetails')}
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/companies">{t('allCompanies')}</Link>
        </Button>
      </div>

      {/* Logo */}
      <Card className="bg-background-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">{t('companyLogo')}</CardTitle>
        </CardHeader>
        <CardContent>
          <LogoUpload
            companyId={company.id}
            currentLogoUrl={company.logoUrl}
            companyName={company.name}
          />
        </CardContent>
      </Card>

      {/* Edit details */}
      <Card className="bg-background-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">{t('companyDetails')}</CardTitle>
        </CardHeader>
        <CardContent>
          <CompanyForm company={company} />
        </CardContent>
      </Card>

      {/* Invite manager */}
      <Card className="bg-background-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">{t('inviteTeamMember')}</CardTitle>
        </CardHeader>
        <CardContent>
          <InviteManagerForm companyId={company.id} />
        </CardContent>
      </Card>

      {/* Managers list */}
      <Card className="bg-background-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">{t('teamMembers')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ManagersList
            companyId={company.id}
            managers={company.managers ?? []}
            currentUserId={currentUserId}
          />
        </CardContent>
      </Card>
    </div>
  );
}
