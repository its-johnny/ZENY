import Link from 'next/link';
import { Button } from '@zeny/ui';

export default function HomePage() {
  return (
    /* Hero section (43.1) */
    <section
      className="flex min-h-screen flex-col items-center justify-center gap-8 p-8"
      aria-labelledby="hero-heading"
    >
      <div className="text-center">
        <h1 id="hero-heading" className="text-5xl font-bold text-foreground">
          ZENY
        </h1>
        <p className="mt-4 text-xl text-foreground-secondary">
          Discover and purchase tickets for live events
        </p>
      </div>
      <nav aria-label="Get started" className="flex gap-4">
        <Button asChild>
          <Link href="/events">Browse Events</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/login">Sign In</Link>
        </Button>
      </nav>
    </section>
  );
}
