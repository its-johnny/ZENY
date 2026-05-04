import Link from 'next/link';

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-destructive">Access Denied</h1>
        <p className="text-foreground-secondary text-lg">
          You do not have permission to access the backoffice.
        </p>
        <p className="text-foreground-secondary">
          This area requires <span className="text-foreground font-semibold">SUPERADMIN</span> or{' '}
          <span className="text-foreground font-semibold">SUPPORT</span> role.
        </p>
        <Link
          href="/login"
          className="inline-block mt-4 px-6 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity"
        >
          Back to Login
        </Link>
      </div>
    </div>
  );
}
