import { notFound } from 'next/navigation';
import { NewYearCountdownScreen } from './components/NewYearCountdownScreen';
import { NEW_YEAR_ROUTE_ENABLED } from '@/lib/utils/new-year-countdown';
import type { NewYearPageProps, NewYearPreviewMode } from '@/lib/types/new-year';

function parsePreviewMode(value: string | undefined): NewYearPreviewMode | null {
  if (value === 'final' || value === 'saludo') {
    return value;
  }
  return null;
}

export default async function NewYearPage({ searchParams }: NewYearPageProps) {
  if (!NEW_YEAR_ROUTE_ENABLED) {
    notFound();
  }

  const params = await searchParams;
  return <NewYearCountdownScreen previewMode={parsePreviewMode(params.vista)} />;
}
