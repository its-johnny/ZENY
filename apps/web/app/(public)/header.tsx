'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button } from '@zeny/ui';
import { Menu, X, LayoutDashboard, Compass, LogIn, ShieldAlert } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { useAuthStore } from '@/lib/auth/token-store';

export function PublicHeader() {
  const tNav = useTranslations('nav');
  const tAuth = useTranslations('auth');
  const user = useAuthStore((s) => s.user);
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Check if user is administrator
  const isSystemAdmin = user && (user.role === 'SUPERADMIN' || user.role === 'SUPPORT');

  return (
    <header className="glass-nav sticky top-0 w-full transition-all duration-300">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Left: Premium logo representation */}
        <Link
          href="/"
          className="flex items-center gap-3 font-extrabold text-xl text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-violet rounded-md"
          aria-label={tNav('home')}
        >
          {/* Logo element image with fallback */}
          <div className="relative h-8 w-8 overflow-hidden rounded-lg bg-neon-violet/10 border border-neon-violet/30 flex items-center justify-center">
            {/* Standard image tag to ensure reliable execution in local monorepo */}
            <img 
              src="/zenylogo.png" 
              alt="ZENY" 
              className="h-6 w-6 object-contain"
              onError={(e) => {
                // If image fails, convert back to CSS background icon fallback
                e.currentTarget.style.display = 'none';
              }} 
            />
          </div>
          <span className="bg-gradient-to-r from-foreground via-foreground-secondary to-neon-cyan bg-clip-text text-transparent tracking-widest font-black">
            ZENY
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav aria-label={tNav('mainNavigation')} className="hidden md:flex items-center gap-6">
          <Link
            href="/"
            className="text-sm font-semibold text-foreground-secondary hover:text-foreground transition-colors py-1.5 px-3 rounded-lg hover:bg-foreground/5"
          >
            Inicio
          </Link>
          <Link
            href="/events"
            className="text-sm font-semibold text-foreground-secondary hover:text-foreground transition-colors py-1.5 px-3 rounded-lg hover:bg-foreground/5 flex items-center gap-1.5"
          >
            <Compass className="h-4 w-4 text-neon-cyan" />
            <span>{tNav('events')}</span>
          </Link>
          
          {isSystemAdmin && (
            <Link
              href="/backoffice/dashboard"
              className="text-sm font-semibold text-neon-violet hover:text-neon-magenta transition-colors py-1.5 px-3 rounded-lg hover:bg-foreground/5 flex items-center gap-1.5 border border-neon-violet/30 bg-neon-violet/5"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>Backoffice</span>
            </Link>
          )}
        </nav>

        {/* Right side: theme, auth, dashboard */}
        <div className="hidden md:flex items-center gap-4">
          <ThemeToggle />
          
          {user ? (
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-foreground-secondary">
                {user.username}
              </span>
              <Button asChild size="sm" className="rounded-full bg-gradient-to-r from-neon-violet to-neon-magenta text-white font-bold hover:shadow-[0_0_15px_rgba(123,47,190,0.25)] border-0">
                <Link href="/dashboard" className="flex items-center gap-2">
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Panel</span>
                </Link>
              </Button>
            </div>
          ) : (
            <Button asChild size="sm" className="rounded-full bg-transparent hover:bg-foreground/5 text-foreground border border-glass-border hover:border-neon-violet/50 font-bold transition-all duration-300">
              <Link href="/login" className="flex items-center gap-2">
                <LogIn className="h-4 w-4 text-neon-magenta" />
                <span>{tAuth('signIn')}</span>
              </Link>
            </Button>
          )}
        </div>

        {/* Mobile controls */}
        <div className="flex md:hidden items-center gap-3">
          <ThemeToggle />
          
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg glass-panel border-glass-border text-foreground hover:text-neon-cyan transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

      </div>

      {/* Mobile Drawer (Menu overlay) */}
      {mobileMenuOpen && (
        <div className="md:hidden glass-sheet fixed inset-y-0 right-0 z-40 w-72 h-screen p-6 flex flex-col justify-between shadow-2xl animate-fade-in">
          
          <div className="space-y-8 pt-10">
            {/* Header / Brand */}
            <div className="flex items-center justify-between pb-6 border-b border-glass-border">
              <span className="bg-gradient-to-r from-white to-neon-cyan bg-clip-text text-transparent font-black tracking-widest text-lg">
                ZENY
              </span>
              <button 
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 rounded-full hover:bg-foreground/5 text-foreground-secondary hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Navigation links */}
            <nav className="flex flex-col gap-4">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="text-base font-medium text-foreground-secondary hover:text-foreground transition-colors py-2 px-3 rounded-lg hover:bg-foreground/5"
              >
                Inicio
              </Link>
              <Link
                href="/events"
                onClick={() => setMobileMenuOpen(false)}
                className="text-base font-medium text-foreground-secondary hover:text-foreground transition-colors py-2 px-3 rounded-lg hover:bg-foreground/5 flex items-center gap-2"
              >
                <Compass className="h-5 w-5 text-neon-cyan" />
                <span>{tNav('events')}</span>
              </Link>
              
              {isSystemAdmin && (
                <Link
                  href="/backoffice/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-base font-medium text-neon-violet hover:text-neon-magenta transition-colors py-2 px-3 rounded-lg hover:bg-foreground/5 flex items-center gap-2 border border-neon-violet/30 bg-neon-violet/5"
                >
                  <ShieldAlert className="h-5 w-5" />
                  <span>Backoffice</span>
                </Link>
              )}
            </nav>
          </div>

          {/* Footer Auth inside drawer */}
          <div className="pt-6 border-t border-glass-border">
            {user ? (
              <div className="space-y-4">
                <div className="text-center text-sm font-medium text-foreground-secondary">
                  {user.username}
                </div>
                <Button asChild className="w-full rounded-full bg-gradient-to-r from-neon-violet to-neon-magenta text-white font-bold">
                  <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="flex items-center justify-center gap-2">
                    <LayoutDashboard className="h-4 w-4" />
                    <span>Ir a mi panel</span>
                  </Link>
                </Button>
              </div>
            ) : (
              <Button asChild className="w-full rounded-full bg-transparent hover:bg-foreground/5 text-foreground border border-glass-border hover:border-neon-violet/50 font-bold">
                <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="flex items-center justify-center gap-2">
                  <LogIn className="h-4 w-4 text-neon-magenta" />
                  <span>{tAuth('signIn')}</span>
                </Link>
              </Button>
            )}
          </div>

        </div>
      )}

    </header>
  );
}
