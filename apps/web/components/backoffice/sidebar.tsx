'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  Users,
  Building2,
  ScrollText,
  LayoutDashboard,
  LogOut,
  CalendarDays,
  ShieldCheck,
} from 'lucide-react';
import { useAuthStore } from '@/lib/auth/token-store';
import { useAuth } from '@/lib/backoffice/auth/use-auth';
import { LanguageSwitcher } from '@/components/language-switcher';

const navItems = [
  { href: '/backoffice/dashboard', labelKey: 'dashboard' as const, icon: LayoutDashboard },
  { href: '/backoffice/users', labelKey: 'users' as const, icon: Users },
  { href: '/backoffice/companies', labelKey: 'companies' as const, icon: Building2 },
  { href: '/backoffice/events', labelKey: 'events' as const, icon: CalendarDays },
  { href: '/backoffice/audit-logs', labelKey: 'auditLogs' as const, icon: ScrollText },
];

export function Sidebar() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const { logout } = useAuth();
  const t = useTranslations('nav');

  return (
    <aside className="relative w-64 min-h-screen flex flex-col border-r border-glass-border liquid-glass">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-primary/20 blur-3xl"
      />

      <div className="relative px-6 py-5 border-b border-glass-border">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-magenta shadow-[0_8px_30px_-12px_rgba(192,38,211,0.7)]">
            <ShieldCheck className="h-4.5 w-4.5 text-white" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground-secondary/70">
              ZENY
            </span>
            <span className="text-sm font-semibold text-foreground tracking-tight">
              {t('backofficeTitle')}
            </span>
          </div>
        </div>
      </div>

      <nav
        className="relative flex-1 px-3 py-4 space-y-1.5"
        aria-label={t('mainNavigation')}
      >
        {navItems.map(({ href, labelKey, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={[
                'group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-300',
                isActive
                  ? 'text-white bg-gradient-to-r from-primary/85 to-magenta/85 shadow-[0_10px_30px_-12px_rgba(123,47,190,0.65)] border border-white/10'
                  : 'text-foreground-secondary hover:text-foreground hover:bg-foreground/5 border border-transparent hover:border-glass-border',
              ].join(' ')}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-0.5 rounded-r-full bg-neon-cyan shadow-[0_0_8px_rgba(0,229,255,0.8)]"
                />
              )}
              <Icon
                className={[
                  'h-4 w-4 flex-shrink-0 transition-transform duration-300',
                  isActive
                    ? 'text-white'
                    : 'text-foreground-secondary group-hover:text-neon-cyan group-hover:scale-110',
                ].join(' ')}
                aria-hidden="true"
              />
              <span className="tracking-tight">{t(labelKey)}</span>
            </Link>
          );
        })}
      </nav>

      <div className="relative px-4 py-4 border-t border-glass-border space-y-3">
        <LanguageSwitcher />
        {user && (
          <div className="px-3 py-2.5 rounded-xl liquid-glass border border-glass-border">
            <p className="text-xs font-semibold text-foreground truncate">
              {user.email}
            </p>
            <p className="text-[10px] uppercase tracking-widest text-foreground-secondary/80 mt-0.5">
              {user.globalRole}
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={() => void logout()}
          className="group flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground-secondary hover:text-foreground border border-transparent hover:border-destructive/40 hover:bg-destructive/5 transition-all duration-300"
          aria-label={t('signOut')}
        >
          <LogOut
            className="h-4 w-4 flex-shrink-0 group-hover:text-destructive transition-colors"
            aria-hidden="true"
          />
          {t('signOut')}
        </button>
      </div>
    </aside>
  );
}
