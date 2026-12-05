'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const enlaces = [
  { href: '/home', texto: 'Inicio', icono: '🏠' },
  { href: '/productos', texto: 'Productos', icono: '📦' },
  { href: '/escanear', texto: 'Escanear', icono: '📷' },
  { href: '/movimientos', texto: 'Movimientos', icono: '↕️' },
  { href: '/ajustes', texto: 'Ajustes', icono: '⚙️' },
];

export default function BarraNavegacion() {
  const ruta = usePathname();
  if (ruta === '/') return null; // la pantalla Splash no lleva barra
  return (
    <nav className="barra">
      {enlaces.map((e) => (
        <Link key={e.href} href={e.href} className={ruta.startsWith(e.href) ? 'activo' : ''}>
          <span aria-hidden="true">{e.icono}</span>
          <small>{e.texto}</small>
        </Link>
      ))}
    </nav>
  );
}
