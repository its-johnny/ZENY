'use client';

import {
  HeroSection,
  FeaturedEvents,
  CategoryGrid,
  FeaturesSection,
  CtaSection,
} from '@/components/features/landing';

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <FeaturedEvents />
      <CategoryGrid />
      <FeaturesSection />
      <CtaSection />
    </>
  );
}
