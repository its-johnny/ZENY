'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation'; // Next.js standard hook
import { useTranslations } from 'next-intl';
import { DashboardHeaderActions } from './dashboard-header-actions';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { 
  LayoutDashboard, 
  Compass, 
  Building2, 
  MapPin, 
  User,
  ShieldAlert
} from 'lucide-react';
import { useAuthStore } from '@/lib/auth/token-store';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);

  const isSystemAdmin = user && (user.role === 'SUPERADMIN' || user.role === 'SUPPORT');

  const navItems = [
    { href: '/dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { href: '/events', label: t('events'), icon: Compass },
    { href: '/companies', label: t('companies'), icon: Building2 },
    { href: '/venues', label: t('venues'), icon: MapPin },
    { href: '/profile', label: t('profile'), icon: User },
  ];

  return (
    <div className="min-h-screen bg-transparent flex flex-col text-white pb-16 md:pb-0">
      
      {/* 1. Header (Glassmorphic) */}
      <header className="sticky top-0 z-30 border-b border-glass-border glass-nav">
        <nav className="flex items-center justify-between px-6 py-4" aria-label={t('mainNavigation')}>
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-xl font-extrabold text-white tracking-widest hover:text-neon-cyan transition-colors"
            aria-label={t('zenyDashboardHome')}
          >
            <div className="h-7 w-7 rounded-md bg-neon-violet/10 border border-neon-violet/30 flex items-center justify-center">
              <img src="/zenylogo.png" alt="ZENY" className="h-5 w-5 object-contain" />
            </div>
            <span>ZENY</span>
          </Link>
          <div className="flex items-center gap-4">
            {isSystemAdmin && (
              <Link
                href="/backoffice/dashboard"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-neon-violet border border-neon-violet/30 bg-neon-violet/5 rounded-full hover:bg-neon-violet/10 transition-all duration-200"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Backoffice</span>
              </Link>
            )}
            <DashboardHeaderActions />
            <ThemeToggle />
          </div>
        </nav>
      </header>

      {/* 2. Main Dashboard Body Wrapper */}
      <div className="flex flex-1">
        
        {/* Sidebar for Desktop */}
        <aside className="hidden md:block w-64 shrink-0 border-r border-glass-border/30 bg-white/1 backdrop-blur-md">
          <nav className="sticky top-[65px] space-y-1.5 px-4 py-8" aria-label={t('mainNavigation')}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold tracking-wide transition-all duration-300 ${
                    isActive
                      ? 'bg-gradient-to-r from-neon-violet/20 to-neon-magenta/10 text-white border border-neon-violet/30 shadow-[0_0_15px_rgba(123,47,190,0.15)]'
                      : 'text-foreground-secondary/80 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className={`h-4.5 w-4.5 transition-colors duration-300 ${isActive ? 'text-neon-cyan' : 'text-foreground-secondary/70'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main Dashboard Pages (id="main-content" skipped target) */}
        <main id="main-content" className="flex-1 px-4 py-8 md:px-8 lg:px-10 overflow-y-auto" tabIndex={-1}>
          {children}
        </main>
      </div>

      {/* 3. Responsive Slim Bottom Navigation Bar for Mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 border-t border-glass-border glass-panel z-40 flex items-center justify-around px-2 pb-safe shadow-[0_-8px_30px_rgba(0,0,0,0.4)]">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-bold uppercase tracking-wider transition-all duration-300 ${
                isActive
                  ? 'text-neon-cyan'
                  : 'text-foreground-secondary/60 hover:text-white'
              }`}
            >
              <Icon className={`h-5 w-5 mb-0.5 transition-all duration-300 ${isActive ? 'scale-110 drop-shadow-[0_0_8px_rgba(0,229,255,0.4)]' : ''}`} />
              <span className="scale-[0.95]">{item.label}</span>
            </Link>
          );
        })}
      </nav>

    </div>
  );
}
