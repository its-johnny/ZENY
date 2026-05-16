import { PurchaseFlow } from '@/components/features/purchase/purchase-flow';

interface PurchasePageProps {
  params: { id: string };
}

export default function PurchasePage({ params }: PurchasePageProps) {
  return (
    <div id="main-content" className="container mx-auto px-4 sm:px-6 py-8 max-w-3xl">
      <PurchaseFlow eventId={params.id} />
    </div>
  );
}
