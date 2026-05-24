import { BackofficeAuthGate } from '@/components/backoffice/backoffice-auth-gate';

interface BackofficeLayoutProps {
  children: React.ReactNode;
}

export default function BackofficeLayout({ children }: BackofficeLayoutProps) {
  return (
    <BackofficeAuthGate>
      <div className="min-h-screen bg-black text-white">
        {children}
      </div>
    </BackofficeAuthGate>
  );
}
