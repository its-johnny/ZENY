import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ApolloClientProvider } from '@/lib/apollo/provider';
import { AuthProvider } from '@/lib/auth/auth-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'ZENY Backoffice',
  description: 'Internal administration panel for ZENY platform operators',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        <ApolloClientProvider>
          <AuthProvider>{children}</AuthProvider>
        </ApolloClientProvider>
      </body>
    </html>
  );
}
