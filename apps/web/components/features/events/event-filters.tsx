'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { Button, Input } from '@zeny/ui';

const CATEGORIES = [
  'Music',
  'Sports',
  'Arts',
  'Food',
  'Technology',
  'Business',
  'Other',
];

export function EventFilters() {
  const t = useTranslations('events');
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      params.delete('page');
      router.push(`/events?${params.toString()}`);
    },
    [router, searchParams]
  );

  const currentCategory = searchParams.get('category');
  const currentSearch = searchParams.get('search') ?? '';
  const currentDateFrom = searchParams.get('dateFrom') ?? '';
  const currentDateTo = searchParams.get('dateTo') ?? '';

  return (
    /* role="search" marks this as a search landmark (43.1) */
    <div className="space-y-4" role="search" aria-label={t('filterEvents')}>
      {/* Explicit label for search input (43.2) */}
      <div>
        <label htmlFor="event-search" className="sr-only">
          {t('searchEvents')}
        </label>
        <Input
          id="event-search"
          type="search"
          placeholder={t('searchPlaceholder')}
          defaultValue={currentSearch}
          onChange={(e) => {
            const val = e.target.value;
            const timer = setTimeout(() => updateParam('search', val || null), 400);
            return () => clearTimeout(timer);
          }}
          className="bg-background-surface border-border"
        />
      </div>

      {/* fieldset/legend groups category buttons for screen readers (43.1, 43.2) */}
      <fieldset>
        <legend className="text-xs font-medium text-foreground-secondary mb-2">
          {t('category')}
        </legend>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={!currentCategory ? 'default' : 'outline'}
            size="sm"
            onClick={() => updateParam('category', null)}
            aria-pressed={!currentCategory}
          >
            {t('categoryAll')}
          </Button>
          {CATEGORIES.map((cat) => (
            <Button
              key={cat}
              variant={currentCategory === cat ? 'default' : 'outline'}
              size="sm"
              onClick={() => updateParam('category', cat)}
              aria-pressed={currentCategory === cat}
            >
              {cat}
            </Button>
          ))}
        </div>
      </fieldset>

      {/* Date range with explicit htmlFor labels (43.2) */}
      <fieldset>
        <legend className="text-xs font-medium text-foreground-secondary mb-2">
          {t('dateRange')}
        </legend>
        <div className="flex gap-2">
          <div className="flex-1">
            <label htmlFor="date-from" className="text-xs text-foreground-secondary mb-1 block">
              {t('dateFrom')}
            </label>
            <Input
              id="date-from"
              type="date"
              value={currentDateFrom}
              onChange={(e) => updateParam('dateFrom', e.target.value || null)}
              className="bg-background-surface border-border"
            />
          </div>
          <div className="flex-1">
            <label htmlFor="date-to" className="text-xs text-foreground-secondary mb-1 block">
              {t('dateTo')}
            </label>
            <Input
              id="date-to"
              type="date"
              value={currentDateTo}
              onChange={(e) => updateParam('dateTo', e.target.value || null)}
              className="bg-background-surface border-border"
            />
          </div>
        </div>
      </fieldset>
    </div>
  );
}
