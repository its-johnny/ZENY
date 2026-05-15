import type { ReactNode } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('nav');

  return (
    <div className="min-h-screen bg-background">
      {/* Semantic header + nav landmarks (43.1) */}
      <header className="border-b border-border bg-background-card">
        <nav className="px-6 py-4" aria-label={t('mainNavigation')}>
          <Link
            href="/dashboard"
            className="text-lg font-semibold text-foreground hover:text-primary transition-colors"
            aria-label={t('zenyDashboardHome')}
          >
            ZENY
          </Link>
        </nav>
      </header>
      {/* id="main-content" is the skip-link target (43.3) */}
      <main id="main-content" className="container mx-auto px-6 py-8" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
