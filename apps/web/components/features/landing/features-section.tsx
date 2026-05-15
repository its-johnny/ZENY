'use client';

import { useTranslations } from 'next-intl';
import { ShieldCheck, Zap, WifiOff } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@zeny/ui';

const features = [
  { icon: ShieldCheck, titleKey: 'featureSecure' as const, descKey: 'featureSecureDesc' as const },
  { icon: Zap, titleKey: 'featureInstant' as const, descKey: 'featureInstantDesc' as const },
  { icon: WifiOff, titleKey: 'featureOffline' as const, descKey: 'featureOfflineDesc' as const },
];

export function FeaturesSection() {
  const t = useTranslations('home');

  return (
    <section className="px-4 py-20" aria-labelledby="features-heading">
      <div className="mx-auto max-w-7xl">
        {/* Section header */}
        <div className="text-center mb-12">
          <h2
            id="features-heading"
            className="text-3xl font-bold text-foreground sm:text-4xl"
          >
            {t('whyZeny')}
          </h2>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map(({ icon: Icon, titleKey, descKey }) => (
            <Card
              key={titleKey}
              className="bg-background-card border-border hover:border-primary/50 transition-colors"
            >
              <CardHeader>
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-primary/20 to-violet/20 mb-3">
                  <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
                </div>
                <CardTitle className="text-lg text-foreground">
                  {t(titleKey)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-foreground-secondary text-sm">
                  {t(descKey)}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
