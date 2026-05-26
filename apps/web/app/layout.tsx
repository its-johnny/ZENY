import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import { ClientBoot } from '@/components/system/client-boot';
import { ApolloClientProvider } from '@/lib/apollo/provider';
import { AuthProvider } from '@/lib/auth/auth-provider';
import { ThemeProvider, ThemeScript } from '@/lib/theme';
import { RouteAnnouncerFix } from '@/lib/utils/route-announcer-fix';
import { Toaster } from '@/components/ui/toast';
import { LiquidBackground } from '@/components/shared/liquid-background';
import { ApiHealthBanner } from '@/components/system/api-health-banner';
import { CookieConsentBanner } from '@/components/system/cookie-consent-banner';
import { MotionRoot } from '@/components/system/motion-root';
import './globals.css';

export const metadata: Metadata = {
  title: 'ZENY — Ticketing Platform',
  description: 'Discover and purchase tickets for live events',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();
  const t = await getTranslations('common');

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        {/* Skip to main content - WCAG 2.4.1 (43.3) */}
        <a href="#main-content" className="skip-link">
          {t('skipToContent')}
        </a>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ClientBoot>
          <ApolloClientProvider>
            <AuthProvider>
              <ThemeProvider>
                <MotionRoot>
                  <RouteAnnouncerFix />
                  <ApiHealthBanner />
                  <LiquidBackground>{children}</LiquidBackground>
                  <Toaster />
                  <CookieConsentBanner />
                </MotionRoot>
              </ThemeProvider>
            </AuthProvider>
          </ApolloClientProvider>
          </ClientBoot>
        </NextIntlClientProvider>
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
