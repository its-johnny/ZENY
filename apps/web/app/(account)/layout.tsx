import type { ReactNode } from 'react';

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      {/* id="main-content" is the skip-link target (43.3) */}
      <main id="main-content" className="container mx-auto px-6 py-8" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
