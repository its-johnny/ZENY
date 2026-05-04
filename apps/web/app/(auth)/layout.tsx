import type { ReactNode } from 'react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      {/* id="main-content" is the skip-link target (43.3) */}
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
