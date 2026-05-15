'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarDays,
  MapPin,
  ScrollText,
  Settings,
} from 'lucide-react';

const navItems = [
  { href: '/dashboard', labelKey: 'dashboard' as const, icon: LayoutDashboard },
  { href: '/users', labelKey: 'users' as const, icon: Users },
  { href: '/companies', labelKey: 'companies' as const, icon: Building2 },
  { href: '/events', labelKey: 'events' as const, icon: CalendarDays },
  { href: '/venues', labelKey: 'venues' as const, icon: MapPin },
  { href: '/audit-logs', labelKey: 'auditLogs' as const, icon: ScrollText },
  { href: '/settings', labelKey: 'settings' as const, icon: Settings },
];

/**
 * Backoffice sidebar navigation.
 */
export function SidebarNav() {
  const t = useTranslations('nav');

  return (
    <aside className="flex w-64 flex-col border-r border-border bg-background-card">
      <div className="flex h-16 items-center border-b border-border px-6">
        <span className="text-lg font-bold text-foreground">ZENY</span>
        <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-xs font-medium text-primary-foreground">
          Backoffice
        </span>
      </div>
      <nav className="flex-1 space-y-1 p-4" aria-label={t('mainNavigation')}>
        {navItems.map(({ href, labelKey, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-foreground-secondary transition-colors hover:bg-background-surface hover:text-foreground"
          >
            <Icon className="h-4 w-4 shrink-0" />
            {t(labelKey)}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
