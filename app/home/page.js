'use client';
// PANTALLA HOME (vista generada del lado del CLIENTE).
// Se arma en el navegador con los datos LOCALES de IndexedDB, así funciona igual
// con o sin conexión.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { todos, leerPreferencias } from '@/lib/localdb';
import EstadoConexion from '@/components/EstadoConexion';

export default function Home() {
  const [datos, setDatos] = useState(null);

  async function cargar() {
    const [productos, cola, historial] = await Promise.all([todos('productos'), todos('cola'), todos('historial')]);
    let ultimaSync = null;
    try {
      ultimaSync = localStorage.getItem('sf-ultima-sync');
    } catch {}
    setDatos({
      productos,
      bajos: productos.filter((p) => p.existencia <= p.minimo),
      pendientes: cola.length,
      hoy: historial.filter((m) => m.fecha?.slice(0, 10) === new Date().toISOString().slice(0, 10)).length,
      ultimaSync,
      prefs: leerPreferencias(),
    });
  }

  useEffect(() => {
    cargar();
    // El service worker avisa cuando termina de sincronizar en segundo plano.
    const alMensaje = (e) => e.data?.tipo === 'sync-completo' && cargar();
    navigator.serviceWorker?.addEventListener('message', alMensaje);
    window.addEventListener('online', cargar);
    return () => {
      navigator.serviceWorker?.removeEventListener('message', alMensaje);
      window.removeEventListener('online', cargar);
    };
  }, []);

  if (!datos) return <p className="sub">Cargando…</p>;

  return (
    <>
      <div className="fila" style={{ justifyContent: 'space-between' }}>
        <h1>Hola, {datos.prefs.usuario}</h1>
        <EstadoConexion />
      </div>
      <p className="sub">
        Sucursal {datos.prefs.sucursal} · Última sincronización:{' '}
        {datos.ultimaSync ? new Date(datos.ultimaSync).toLocaleString('es-MX') : 'nunca'}
      </p>

      <div className="tarjetas">
        <div className="tarjeta">
          <div className="num">{datos.productos.length}</div>
          <div className="etq">Productos</div>
        </div>
        <div className="tarjeta">
          <div className="num" style={{ color: datos.bajos.length ? 'var(--rojo)' : undefined }}>{datos.bajos.length}</div>
          <div className="etq">En existencia mínima</div>
        </div>
        <div className="tarjeta">
          <div className="num">{datos.hoy}</div>
          <div className="etq">Movimientos hoy</div>
        </div>
        <div className="tarjeta">
          <div className="num">{datos.pendientes}</div>
          <div className="etq">Pendientes de enviar</div>
        </div>
      </div>

      <h2>Acciones rápidas</h2>
      <div className="fila">
        <Link className="boton" href="/escanear">📷 Escanear producto</Link>
        <Link className="boton sec" href="/movimientos">Registrar movimiento</Link>
        <Link className="boton sec" href="/productos">Ver catálogo</Link>
      </div>

      <h2>Productos por surtir</h2>
      {datos.bajos.length === 0 ? (
        <p className="sub">Ningún producto está en su mínimo.</p>
      ) : (
        <ul className="lista">
          {datos.bajos.map((p) => (
            <li key={p.id} className="bajo">
              <span>
                <strong>{p.nombre}</strong>
                <br />
                <small>Quedan {p.existencia} · mínimo {p.minimo}</small>
              </span>
              <Link href={`/movimientos?producto=${p.id}&tipo=entrada`}>Surtir</Link>
            </li>
          ))}
        </ul>
      )}
      <p className="sub" style={{ marginTop: 16 }}>
        <span className="chip info">CSR</span> Esta pantalla se genera en el navegador con datos de IndexedDB.
      </p>
    </>
  );
}
