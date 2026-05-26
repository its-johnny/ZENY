'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Search } from 'lucide-react';
import { Button, Input } from '@zeny/ui';
import Link from 'next/link';

export function HeroSection() {
  const t = useTranslations('home');
  const tAuth = useTranslations('auth');
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/events?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <section
      className="relative flex min-h-[90vh] flex-col items-center justify-center px-4 py-20 overflow-hidden"
      aria-labelledby="hero-heading"
    >
      {/* Gradient background */}
      <div
        className="absolute inset-0 -z-10"
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-violet/10 to-magenta/5" />
        <div className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-violet/10 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-64 w-64 rounded-full bg-magenta/5 blur-3xl" />
      </div>

      <div className="mx-auto max-w-4xl text-center space-y-8">
        <div className="flex justify-center">
          <div className="relative h-16 w-16 overflow-hidden rounded-2xl border border-glass-border bg-glass-bg flex items-center justify-center">
            <img src="/zenylogo.png" alt="ZENY" className="h-10 w-10 object-contain" />
          </div>
        </div>

        {/* Title */}
        <div className="space-y-4">
          <h1
            id="hero-heading"
            className="text-6xl font-extrabold tracking-tight text-foreground sm:text-7xl md:text-8xl bg-gradient-to-r from-primary via-violet to-magenta bg-clip-text text-transparent"
          >
            {t('heroTitle')}
          </h1>
          <p className="text-xl text-foreground-secondary sm:text-2xl md:text-3xl font-light">
            {t('heroSubtitle')}
          </p>
          <p className="text-base text-foreground-secondary/80 max-w-2xl mx-auto">
            {t('heroDescription')}
          </p>
        </div>

        {/* Search bar */}
        <form
          onSubmit={handleSearch}
          className="mx-auto max-w-xl"
          role="search"
          aria-label={t('searchPlaceholder')}
        >
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-foreground-secondary"
              aria-hidden="true"
            />
            <Input
              type="search"
              placeholder={t('searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-14 pl-12 pr-4 text-base bg-background-surface border-border rounded-full placeholder:text-foreground-secondary/60"
              aria-label={t('searchPlaceholder')}
            />
          </div>
        </form>

        {/* CTA buttons */}
        <nav aria-label={t('getStarted')} className="flex flex-wrap items-center justify-center gap-4">
          <Button asChild size="lg" className="rounded-full px-8 text-base">
            <Link href="/events">{t('browseEvents')}</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="rounded-full px-8 text-base">
            <Link href="/login">{tAuth('signIn')}</Link>
          </Button>
        </nav>
      </div>
    </section>
  );
}
