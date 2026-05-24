import type { ReactNode } from 'react';
import { Sidebar } from '@/components/backoffice/sidebar';
import { ToastContainer } from '@/components/backoffice/toast-container';
import { BackofficeAuthGate } from '@/components/backoffice/backoffice-auth-gate';

export default function BackofficeLayout({ children }: { children: ReactNode }) {
  return (
    <BackofficeAuthGate>
      <div className="flex min-h-screen bg-zinc-950 text-white">
        <Sidebar />
        <main id="main-content" className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="container mx-auto px-6 py-8">{children}</div>
        </main>
        <ToastContainer />
      </div>
    </BackofficeAuthGate>
  );
}
