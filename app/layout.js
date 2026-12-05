import './globals.css';
import RegistroSW from '@/components/RegistroSW';
import BarraNavegacion from '@/components/BarraNavegacion';

export const metadata = {
  title: 'StockFácil',
  description: 'Control de inventario para Ferretería El Tornillo',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'StockFácil', statusBarStyle: 'black-translucent' },
};

export const viewport = {
  themeColor: '#1d3557',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="es-MX">
      <body>
        <RegistroSW />
        <main className="contenedor">{children}</main>
        <BarraNavegacion />
      </body>
    </html>
  );
}
