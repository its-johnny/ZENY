'use client';

import { use } from 'react';
import { ConfirmationView } from '@/components/features/purchase/confirmation-view';

interface ConfirmationPageProps {
  params: Promise<{ orderId: string }>;
}

export default function ConfirmationPage({ params }: ConfirmationPageProps) {
  const { orderId } = use(params);
  return (
    <div id="main-content" className="container mx-auto px-4 sm:px-6 py-12 max-w-2xl">
      <ConfirmationView orderId={orderId} />
    </div>
  );
}
