'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/lib/auth/token-store';
import { canAccessBackoffice } from '@zeny/auth';

interface BackofficeAuthGateProps {
  children: React.ReactNode;
}

export function BackofficeAuthGate({ children }: BackofficeAuthGateProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, accessToken, authReady } = useAuthStore();

  useEffect(() => {
    if (!authReady) {
      return;
    }

    if (!accessToken) {
      const nextQuery = encodeURIComponent(pathname);
      router.push(`/login?next=${nextQuery}`);
      return;
    }

    if (!canAccessBackoffice(user)) {
      router.push('/backoffice/unauthorized');
    }
  }, [user, accessToken, authReady, pathname, router]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center space-y-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-zinc-400 tracking-wider">Verificando credenciales...</p>
        </div>
      </div>
    );
  }

  if (!accessToken || !canAccessBackoffice(user)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center space-y-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-zinc-400 tracking-wider">Verificando credenciales...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
