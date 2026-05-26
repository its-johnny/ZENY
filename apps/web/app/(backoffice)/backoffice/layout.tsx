import type { ReactNode } from 'react';
import { Sidebar } from '@/components/backoffice/sidebar';
import { ToastContainer } from '@/components/backoffice/toast-container';
import { BackofficeAuthGate } from '@/components/backoffice/backoffice-auth-gate';

export default function BackofficeLayout({ children }: { children: ReactNode }) {
  return (
    <BackofficeAuthGate>
      <div className="relative flex min-h-screen text-foreground overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 mesh-gradient opacity-60"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -top-32 -left-24 -z-10 h-[28rem] w-[28rem] rounded-full bg-primary/15 blur-[140px] animate-float-orb"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -bottom-32 -right-24 -z-10 h-[26rem] w-[26rem] rounded-full bg-magenta/15 blur-[140px] animate-float-orb-reverse"
          style={{ animationDelay: '-6s' }}
        />

        <Sidebar />
        <main
          id="main-content"
          className="relative flex-1 overflow-y-auto overflow-x-hidden"
        >
          <div className="container mx-auto px-6 py-8">{children}</div>
        </main>
        <ToastContainer />
      </div>
    </BackofficeAuthGate>
  );
}
