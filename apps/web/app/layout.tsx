import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ApolloClientProvider } from '@/lib/apollo/provider';
import { AuthProvider } from '@/lib/auth/auth-provider';
import { RouteAnnouncerFix } from '@/lib/utils/route-announcer-fix';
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
          <AuthProvider>
            <RouteAnnouncerFix />
            {children}
          </AuthProvider>
        </ApolloClientProvider>
        {/* Remove role="alert" from Next.js route announcer to prevent
            Playwright strict-mode conflicts with form error alerts.
            The announcer retains aria-live="assertive" for screen readers. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var a=document.getElementById('__next-route-announcer__');if(a)a.removeAttribute('role');var o=new MutationObserver(function(){var a=document.getElementById('__next-route-announcer__');if(a&&a.getAttribute('role')==='alert')a.removeAttribute('role');});o.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['role']});})();`,
          }}
        />
      </body>
    </html>
  );
}
