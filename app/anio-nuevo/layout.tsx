import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Cinzel, Playfair_Display } from 'next/font/google';
import { NEW_YEAR_ROUTE_ENABLED } from '@/lib/utils/new-year-countdown';

const cinzel = Cinzel({
  subsets: ['latin'],
  variable: '--font-nye-display',
  weight: ['500', '600', '700'],
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-nye-serif',
  weight: ['500', '600', '700'],
});

export function generateMetadata(): Metadata {
  if (!NEW_YEAR_ROUTE_ENABLED) {
    return {
      title: 'Página no encontrada',
      robots: { index: false, follow: false },
    };
  }

  return {
    title: 'Cuenta regresiva de Año Nuevo · TresA Design',
    description:
      'Cuenta regresiva al Año Nuevo en horario del Centro de México, de parte de TresA Design.',
    robots: { index: false, follow: false },
  };
}

export default function NewYearLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (!NEW_YEAR_ROUTE_ENABLED) {
    notFound();
  }

  return (
    <div className={`${cinzel.variable} ${playfair.variable} min-h-screen bg-white text-[#1c1917]`}>
      <style>{`html, body { background: #ffffff !important; color: #1c1917 !important; }`}</style>
      {children}
    </div>
  );
}
