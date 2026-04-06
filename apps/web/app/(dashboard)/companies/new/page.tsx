'use client';

import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@zeny/ui';
import { CompanyForm } from '@/components/features/companies/company-form';

export default function NewCompanyPage() {
  const router = useRouter();

  return (
    <div className="max-w-xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Create Company</h1>
        <p className="mt-1 text-sm text-foreground-secondary">
          Set up a new company to manage events and invite your team.
        </p>
      </div>

      <Card className="bg-background-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">Company Details</CardTitle>
        </CardHeader>
        <CardContent>
          <CompanyForm onSuccess={(id) => router.push(`/companies/${id}`)} />
        </CardContent>
      </Card>
    </div>
  );
}
