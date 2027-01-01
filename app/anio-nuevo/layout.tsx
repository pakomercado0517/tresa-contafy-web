import type { Metadata } from 'next';
import { Cinzel, Playfair_Display } from 'next/font/google';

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

export const metadata: Metadata = {
  title: 'Cuenta regresiva de Año Nuevo · TresA Design',
  description:
    'Cuenta regresiva al Año Nuevo en horario del Centro de México, de parte de TresA Design.',
  robots: { index: false, follow: false },
};

export default function NewYearLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={`${cinzel.variable} ${playfair.variable} min-h-screen bg-white text-[#1c1917]`}>
      <style>{`html, body { background: #ffffff !important; color: #1c1917 !important; }`}</style>
      {children}
    </div>
  );
}
