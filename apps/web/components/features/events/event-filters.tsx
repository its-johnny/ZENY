'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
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
      params.delete('page'); // reset pagination on filter change
      router.push(`/events?${params.toString()}`);
    },
    [router, searchParams]
  );

  const currentCategory = searchParams.get('category');
  const currentSearch = searchParams.get('search') ?? '';
  const currentDateFrom = searchParams.get('dateFrom') ?? '';
  const currentDateTo = searchParams.get('dateTo') ?? '';

  return (
    <div className="space-y-4">
      <Input
        type="search"
        placeholder="Search events..."
        defaultValue={currentSearch}
        onChange={(e) => {
          const val = e.target.value;
          const timer = setTimeout(() => updateParam('search', val || null), 400);
          return () => clearTimeout(timer);
        }}
        className="bg-background-surface border-border"
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant={!currentCategory ? 'default' : 'outline'}
          size="sm"
          onClick={() => updateParam('category', null)}
        >
          All
        </Button>
        {CATEGORIES.map((cat) => (
          <Button
            key={cat}
            variant={currentCategory === cat ? 'default' : 'outline'}
            size="sm"
            onClick={() => updateParam('category', cat)}
          >
            {cat}
          </Button>
        ))}
      </div>
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="text-xs text-foreground-secondary mb-1 block">From</label>
          <Input
            type="date"
            value={currentDateFrom}
            onChange={(e) => updateParam('dateFrom', e.target.value || null)}
            className="bg-background-surface border-border"
          />
        </div>
        <div className="flex-1">
          <label className="text-xs text-foreground-secondary mb-1 block">To</label>
          <Input
            type="date"
            value={currentDateTo}
            onChange={(e) => updateParam('dateTo', e.target.value || null)}
            className="bg-background-surface border-border"
          />
        </div>
      </div>
    </div>
  );
}
