'use client';

import { useTranslations } from 'next-intl';

type EventVisibility = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

interface EventVisibilityBadgeProps {
  visibility: EventVisibility;
}

const styles: Record<EventVisibility, string> = {
  DRAFT: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  PUBLISHED: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  ARCHIVED: 'bg-muted text-muted-foreground',
};

const labelKeys: Record<EventVisibility, string> = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
};

export function EventVisibilityBadge({ visibility }: EventVisibilityBadgeProps) {
  const t = useTranslations('events.visibility');

  const label = t(labelKeys[visibility]);

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[visibility]}`}
      /* role="status" lets screen readers announce the visibility state (43.2) */
      role="status"
      aria-label={t('status', { status: label })}
    >
      {label}
    </span>
  );
}
