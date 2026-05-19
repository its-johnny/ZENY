import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { Sidebar } from '@/components/admin/sidebar';
import { ToastContainer } from '@/components/admin/toast-container';
import { REFRESH_TOKEN_COOKIE } from '@/lib/auth/cookies';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const refreshToken = (await cookies()).get(REFRESH_TOKEN_COOKIE)?.value;

  if (!refreshToken) {
    redirect('/login');
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main id="main-content" className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="container mx-auto px-6 py-8">{children}</div>
      </main>
      <ToastContainer />
    </div>
  );
}
