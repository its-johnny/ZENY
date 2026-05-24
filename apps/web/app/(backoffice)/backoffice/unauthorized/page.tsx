'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ShieldAlert, ArrowLeft, LogOut } from 'lucide-react';
import { Button } from '@zeny/ui';
import { useAuthStore } from '@/lib/auth/token-store';

export default function UnauthorizedPage() {
  const t = useTranslations('errors');
  const tc = useTranslations('common');
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Best-effort
    }
    clearAuth();
    window.location.href = '/login';
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12 text-white overflow-hidden">
      {/* Background Neon Glows */}
      <div className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-violet-600/10 blur-[128px]" />
      <div className="absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-rose-600/10 blur-[128px]" />

      <div className="relative w-full max-w-lg rounded-2xl bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] p-8 md:p-12 text-center shadow-2xl">
        {/* Glow Header Accent */}
        <div className="absolute top-0 left-1/2 h-[2px] w-1/2 -translate-x-1/2 bg-gradient-to-r from-transparent via-violet-500 to-transparent" />

        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 shadow-inner">
          <ShieldAlert className="h-8 w-8" />
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl bg-gradient-to-b from-white to-zinc-400 bg-clip-text text-transparent">
          {t('unauthorized')}
        </h1>

        <p className="mt-4 text-base text-zinc-400 leading-relaxed">
          {t('unauthorizedMessage')}
        </p>

        {user && (
          <div className="mt-6 inline-flex items-center gap-2 rounded-lg bg-white/[0.02] px-4 py-2 border border-white/[0.05]">
            <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
            <span className="text-xs text-zinc-400">
              Conectado como <strong className="text-zinc-200">{user.email}</strong> ({user.globalRole || user.role})
            </span>
          </div>
        )}

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button
            asChild
            variant="outline"
            className="w-full sm:w-auto flex items-center gap-2 bg-white/[0.02] border-white/[0.08] hover:bg-white/[0.08] hover:text-white transition-all text-zinc-300"
          >
            <Link href="/backoffice/dashboard">
              <ArrowLeft className="h-4 w-4" />
              {t('backToDashboard') || 'Volver al panel'}
            </Link>
          </Button>

          <Button
            onClick={handleLogout}
            className="w-full sm:w-auto flex items-center gap-2 bg-rose-600 hover:bg-rose-500 border border-rose-500/20 shadow-[0_0_15px_rgba(244,63,94,0.2)] hover:shadow-[0_0_20px_rgba(244,63,94,0.3)] transition-all text-white font-medium"
          >
            <LogOut className="h-4 w-4" />
            {tc('logout') || 'Cerrar sesión'}
          </Button>
        </div>
      </div>
    </div>
  );
}
