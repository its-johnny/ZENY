'use client';

import {
  HeroSection,
  FeaturesSection,
  FeaturedEvents,
  CategoryGrid,
  CtaSection,
} from '@/components/features/landing';
import { LandingMotion, LandingMotionItem } from '@/components/features/landing/landing-motion';

export default function HomePage() {
  return (
    <div className="w-full">
      <LandingMotion>
        <HeroSection />
      </LandingMotion>

      <LandingMotion stagger className="space-y-0">
        <LandingMotionItem>
          <FeaturesSection />
        </LandingMotionItem>
        <LandingMotionItem>
          <FeaturedEvents />
        </LandingMotionItem>
        <LandingMotionItem>
          <CategoryGrid />
        </LandingMotionItem>
        <LandingMotionItem>
          <CtaSection />
        </LandingMotionItem>
      </LandingMotion>
    </div>
  );
}
