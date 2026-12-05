'use client';
// PANTALLA SPLASH (vista del cliente).
// Mientras se muestra el logotipo, prepara los datos: abre la base local (IndexedDB)
// y, si hay conexión, descarga el catálogo remoto. Después redirige a /home.
// Además, al instalar la PWA el sistema operativo muestra su propio splash
// a partir de name, background_color e icons del manifest.
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { todos } from '@/lib/localdb';
import { descargarCatalogo } from '@/lib/sync';

const DURACION_MINIMA = 1500; // ms

export default function Splash() {
  const router = useRouter();
  const [paso, setPaso] = useState('Iniciando…');
  const [avance, setAvance] = useState(10);

  useEffect(() => {
    let cancelado = false;
    const inicio = Date.now();

    (async () => {
      setPaso('Abriendo datos locales…');
      setAvance(35);
      const locales = await todos('productos').catch(() => []);

      if (navigator.onLine) {
        setPaso('Descargando catálogo del servidor…');
        setAvance(65);
        await descargarCatalogo().catch(() => {});
      } else {
        setPaso(locales.length ? 'Sin conexión: usando datos guardados' : 'Sin conexión');
      }

      setAvance(100);
      const espera = Math.max(0, DURACION_MINIMA - (Date.now() - inicio));
      setTimeout(() => !cancelado && router.replace('/home'), espera);
    })();

    return () => {
      cancelado = true;
    };
  }, [router]);

  return (
    <div className="splash" role="status" aria-live="polite">
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-512.png" alt="" />
        <h1>StockFácil</h1>
        <p>Ferretería El Tornillo</p>
        <div className="progreso" aria-hidden="true">
          <div style={{ width: `${avance}%` }} />
        </div>
        <p style={{ fontSize: '0.85rem', marginTop: 12 }}>{paso}</p>
      </div>
    </div>
  );
}
