import CompanyDetailClient from './company-detail-client';

interface CompanyDetailPageProps {
  params: { id: string };
}

export default function CompanyDetailPage({ params }: CompanyDetailPageProps) {
  return <CompanyDetailClient companyId={params.id} />;
}
