'use client';

import {
  HeroSection,
  FeaturesSection,
  FeaturedEvents,
  CategoryGrid,
  CtaSection,
} from '@/components/features/landing';

export default function HomePage() {
  return (
    <div className="relative w-full overflow-hidden">
      <HeroSection />
      <FeaturesSection />
      <FeaturedEvents />
      <CategoryGrid />
      <CtaSection />
    </div>
  );
}
