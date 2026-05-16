'use client';

import { use } from 'react';
import { PurchaseFlow } from '@/components/features/purchase/purchase-flow';

interface PurchasePageProps {
  params: Promise<{ id: string }>;
}

export default function PurchasePage({ params }: PurchasePageProps) {
  const { id } = use(params);

  return (
    <div id="main-content" className="container mx-auto px-4 sm:px-6 py-8 max-w-3xl">
      <PurchaseFlow eventId={id} />
    </div>
  );
}
