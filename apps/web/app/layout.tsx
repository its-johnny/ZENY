import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ApolloClientProvider } from '@/lib/apollo/provider';
import { AuthProvider } from '@/lib/auth/auth-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'ZENY — Ticketing Platform',
  description: 'Discover and purchase tickets for live events',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        {/* Skip to main content - WCAG 2.4.1 (43.3) */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <ApolloClientProvider>
          <AuthProvider>{children}</AuthProvider>
        </ApolloClientProvider>
      </body>
    </html>
  );
}
