import type { ReactNode } from 'react';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-border bg-background-card px-6 py-4">
        <span className="text-lg font-semibold text-foreground">ZENY Dashboard</span>
      </nav>
      <main className="container mx-auto px-6 py-8">{children}</main>
    </div>
  );
}
