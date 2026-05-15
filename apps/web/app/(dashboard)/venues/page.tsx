'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { CURRENT_USER_QUERY, VENUES_QUERY } from '@zeny/api-client';
import { Button, Card, CardContent } from '@zeny/ui';

const PAGE_SIZE = 20;

interface CompanyRole {
  role: string;
  company: { id: string; name: string };
}

interface VenueNode {
  id: string;
  name: string;
  address: string;
  capacity: number | null;
  layoutType: string | null;
}

interface VenueEdge {
  node: VenueNode;
  cursor: string;
}

interface VenuesConnection {
  edges: VenueEdge[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
}

export default function DashboardVenuesPage() {
  const t = useTranslations('venues');
  const tCommon = useTranslations('common');
  const tCompanies = useTranslations('companies');
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [cursorStack, setCursorStack] = useState<string[]>([]);
  const currentCursor = cursorStack[cursorStack.length - 1] ?? null;

  const { data: userData, loading: userLoading } = useQuery<{
    currentUser: { companyRoles: CompanyRole[] };
  }>(CURRENT_USER_QUERY);

  const companies = userData?.currentUser?.companyRoles ?? [];
  const activeCompanyId =
    selectedCompanyId || companies[0]?.company?.id || '';

  const { data: venuesData, loading: venuesLoading } = useQuery<{
    venues: VenuesConnection;
  }>(VENUES_QUERY, {
    variables: {
      companyId: activeCompanyId,
      first: PAGE_SIZE,
      after: currentCursor,
    },
    skip: !activeCompanyId,
  });

  const venues = venuesData?.venues?.edges?.map((edge: VenueEdge) => edge.node) ?? [];
  const hasNext = venuesData?.venues?.pageInfo?.hasNextPage ?? false;
  const endCursor = venuesData?.venues?.pageInfo?.endCursor ?? null;
  const hasPrev = cursorStack.length > 0;

  const goNext = () => {
    if (endCursor) setCursorStack((stack) => [...stack, endCursor]);
  };

  const goPrev = () => {
    setCursorStack((stack) => stack.slice(0, -1));
  };

  const onCompanyChange = (id: string) => {
    setSelectedCompanyId(id);
    setCursorStack([]);
  };

  if (userLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (companies.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
        <Card className="bg-background-card border-border">
          <CardContent className="py-12 text-center">
            <p className="text-sm text-foreground-secondary">
              {t('needCompanyForVenues')}
            </p>
            <Button asChild className="mt-4">
              <Link href="/companies/new">{tCompanies('createCompany')}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            {t('subtitle')}
          </p>
        </div>
        {activeCompanyId && (
          <Button asChild>
            <Link href={`/venues/new?companyId=${activeCompanyId}`}>
              {t('newVenue')}
            </Link>
          </Button>
        )}
      </div>

      {companies.length > 1 && (
        <div>
          <label
            htmlFor="company-select"
            className="block text-sm font-medium text-foreground mb-1"
          >
            {t('company')}
          </label>
          <select
            id="company-select"
            value={activeCompanyId}
            onChange={(e) => onCompanyChange(e.target.value)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {companies.map(({ company }: CompanyRole) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {venuesLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : venues.length === 0 ? (
        <Card className="bg-background-card border-border">
          <CardContent className="py-12 text-center">
            <p className="text-sm text-foreground-secondary">{t('noVenues')}</p>
            <Button asChild className="mt-4">
              <Link href={`/venues/new?companyId=${activeCompanyId}`}>
                {t('createFirstVenue')}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-2">
            {venues.map((venue: VenueNode) => (
              <Link key={venue.id} href={`/venues/${venue.id}`}>
                <Card className="bg-background-card border-border transition-colors hover:border-primary/50 cursor-pointer">
                  <CardContent className="flex items-center justify-between py-4">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {venue.name}
                      </p>
                      <p className="text-xs text-foreground-secondary mt-0.5">
                        {venue.address}
                        {venue.capacity != null && ` · ${venue.capacity} cap`}
                        {venue.layoutType && ` · ${venue.layoutType}`}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {(hasPrev || hasNext) && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={goPrev}
                disabled={!hasPrev}
              >
                {tCommon('previous')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={goNext}
                disabled={!hasNext}
              >
                {tCommon('next')}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
