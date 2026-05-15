'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Music, Trophy, Palette, UtensilsCrossed, Cpu, Briefcase, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@zeny/ui';

const categories = [
  { key: 'Music', icon: Music, translationKey: 'categoryMusic' as const },
  { key: 'Sports', icon: Trophy, translationKey: 'categorySports' as const },
  { key: 'Arts', icon: Palette, translationKey: 'categoryArts' as const },
  { key: 'Food', icon: UtensilsCrossed, translationKey: 'categoryFood' as const },
  { key: 'Technology', icon: Cpu, translationKey: 'categoryTechnology' as const },
  { key: 'Business', icon: Briefcase, translationKey: 'categoryBusiness' as const },
  { key: 'Other', icon: Sparkles, translationKey: 'categoryOther' as const },
];

export function CategoryGrid() {
  const t = useTranslations('home');

  return (
    <section className="px-4 py-20 bg-background-surface/30" aria-labelledby="categories-heading">
      <div className="mx-auto max-w-7xl">
        {/* Section header */}
        <div className="text-center mb-12">
          <h2
            id="categories-heading"
            className="text-3xl font-bold text-foreground sm:text-4xl"
          >
            {t('categories')}
          </h2>
          <p className="mt-3 text-foreground-secondary text-lg">
            {t('categoriesSubtitle')}
          </p>
        </div>

        {/* Category cards */}
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 list-none p-0">
          {categories.map(({ key, icon: Icon, translationKey }) => (
            <li key={key}>
              <Link
                href={`/events?category=${key}`}
                className="block group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-lg"
                aria-label={t(translationKey)}
              >
                <Card className="h-full bg-background-card border-border group-hover:border-primary transition-colors">
                  <CardContent className="flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 group-hover:bg-primary/20 transition-colors">
                      <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      {t(translationKey)}
                    </span>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
