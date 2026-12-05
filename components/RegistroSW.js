'use client';
// Registra el service worker y sincroniza la cola offline al recuperar la conexión.
import { useEffect } from 'react';
import { sincronizarCola } from '@/lib/sync';

export default function RegistroSW() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch((e) => console.error('SW no registrado', e));

    const alVolverLaRed = () => sincronizarCola().catch(() => {});
    window.addEventListener('online', alVolverLaRed);
    if (navigator.onLine) alVolverLaRed();
    return () => window.removeEventListener('online', alVolverLaRed);
  }, []);
  return null;
}
