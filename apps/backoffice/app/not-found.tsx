import Link from 'next/link';
import { Button } from '@zeny/ui';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-primary">404</h1>
        <h2 className="mt-2 text-2xl font-semibold text-foreground">Page Not Found</h2>
        <p className="mt-2 text-foreground-secondary">
          The page you are looking for does not exist.
        </p>
      </div>
      <Button asChild>
        <Link href="/dashboard">Back to Dashboard</Link>
      </Button>
    </main>
  );
}
