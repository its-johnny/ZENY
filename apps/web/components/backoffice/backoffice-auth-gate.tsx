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
  const { user, accessToken } = useAuthStore();

  useEffect(() => {
    // If we have no token, wait for silent refresh or redirect to login
    if (!accessToken) {
      const nextQuery = encodeURIComponent(pathname);
      router.push(`/login?next=${nextQuery}`);
      return;
    }

    // If authenticated but lacks backoffice permissions
    if (!canAccessBackoffice(user)) {
      router.push('/backoffice/unauthorized');
    }
  }, [user, accessToken, pathname, router]);

  // If not authenticated or not backoffice-authorized, show a premium loading indicator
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
