import type { Metadata, Viewport } from 'next';
import { RegistrarSW } from '@/components/RegistrarSW';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sabores | Restaurante',
  description: 'Carta digital, pedidos desde el celular y comandas en tiempo real',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'Sabores',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: '#0f172a',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <RegistrarSW />
        {children}
      </body>
    </html>
  );
}
