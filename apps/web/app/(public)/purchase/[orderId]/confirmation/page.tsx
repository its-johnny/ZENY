import { ConfirmationView } from '@/components/features/purchase/confirmation-view';

interface ConfirmationPageProps {
  params: { orderId: string };
}

export default function ConfirmationPage({ params }: ConfirmationPageProps) {
  return (
    <div id="main-content" className="container mx-auto px-4 sm:px-6 py-12 max-w-2xl">
      <ConfirmationView orderId={params.orderId} />
    </div>
  );
}
