'use client';
import { useEffect, useState } from 'react';

export function useEnLinea() {
  const [enLinea, setEnLinea] = useState(true);
  useEffect(() => {
    const act = () => setEnLinea(navigator.onLine);
    act();
    window.addEventListener('online', act);
    window.addEventListener('offline', act);
    return () => {
      window.removeEventListener('online', act);
      window.removeEventListener('offline', act);
    };
  }, []);
  return enLinea;
}

export default function EstadoConexion() {
  const enLinea = useEnLinea();
  return <span className={`chip ${enLinea ? 'ok' : 'alerta'}`}>{enLinea ? 'En línea' : 'Sin conexión'}</span>;
}
