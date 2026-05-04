type EventVisibility = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

interface EventVisibilityBadgeProps {
  visibility: EventVisibility;
}

const styles: Record<EventVisibility, string> = {
  DRAFT: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  PUBLISHED: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  ARCHIVED: 'bg-muted text-muted-foreground',
};

const labels: Record<EventVisibility, string> = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  ARCHIVED: 'Archived',
};

export function EventVisibilityBadge({ visibility }: EventVisibilityBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[visibility]}`}
      /* role="status" lets screen readers announce the visibility state (43.2) */
      role="status"
      aria-label={`Event status: ${labels[visibility]}`}
    >
      {labels[visibility]}
    </span>
  );
}
