import { NewYearCountdownScreen } from './components/NewYearCountdownScreen';
import type { NewYearPageProps, NewYearPreviewMode } from '@/lib/types/new-year';

function parsePreviewMode(value: string | undefined): NewYearPreviewMode | null {
  if (value === 'final' || value === 'saludo') {
    return value;
  }
  return null;
}

export default async function NewYearPage({ searchParams }: NewYearPageProps) {
  const params = await searchParams;
  return <NewYearCountdownScreen previewMode={parsePreviewMode(params.vista)} />;
}
