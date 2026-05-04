import type { ReactNode } from 'react';

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      {/* id="main-content" is the skip-link target (43.3) */}
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
