import type { ReactNode } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { DashboardHeaderActions } from './dashboard-header-actions';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('nav');

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background-card">
        <nav className="flex items-center justify-between px-6 py-4" aria-label={t('mainNavigation')}>
          <Link
            href="/dashboard"
            className="text-lg font-semibold text-foreground hover:text-primary transition-colors"
            aria-label={t('zenyDashboardHome')}
          >
            ZENY
          </Link>
          <div className="flex items-center gap-4">
            <DashboardHeaderActions />
            <Link
              href="/profile"
              className="text-sm text-foreground-secondary hover:text-foreground transition-colors"
            >
              {t('profile')}
            </Link>
          </div>
        </nav>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden w-56 shrink-0 border-r border-border bg-background-card md:block">
          <nav className="sticky top-[65px] space-y-1 px-3 py-6" aria-label={t('mainNavigation')}>
            <SidebarLink href="/dashboard" label={t('dashboard')} />
            <SidebarLink href="/events" label={t('events')} />
            <SidebarLink href="/companies" label={t('companies')} />
            <SidebarLink href="/venues" label={t('venues')} />
            <SidebarLink href="/profile" label={t('profile')} />
          </nav>
        </aside>

        {/* Main content — id="main-content" is the skip-link target */}
        <main id="main-content" className="flex-1 px-6 py-8 lg:px-10" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="block rounded-md px-3 py-2 text-sm font-medium text-foreground-secondary transition-colors hover:bg-background-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {label}
    </Link>
  );
}
