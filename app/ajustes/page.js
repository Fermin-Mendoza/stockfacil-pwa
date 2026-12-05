'use client';
// AJUSTES: preferencias locales (localStorage), notificaciones locales y push,
// instalación de la PWA e información del dispositivo.
import { useEffect, useState } from 'react';
import { leerPreferencias, guardarPreferencias, reemplazarProductos } from '@/lib/localdb';
import { descargarCatalogo } from '@/lib/sync';
import { pedirPermiso, notificarLocal, suscribirPush, soportaNotificaciones } from '@/lib/notify';

export default function Ajustes() {
  const [prefs, setPrefs] = useState(null);
  const [permiso, setPermiso] = useState('default');
  const [mensaje, setMensaje] = useState(null);
  const [instalador, setInstalador] = useState(null);
  const [bateria, setBateria] = useState(null);

  useEffect(() => {
    setPrefs(leerPreferencias());
    setPermiso(soportaNotificaciones() ? Notification.permission : 'no-soportado');

    // Botón "Instalar app" (Chrome/Edge/Android).
    const alPoderInstalar = (e) => {
      e.preventDefault();
      setInstalador(e);
    };
    window.addEventListener('beforeinstallprompt', alPoderInstalar);

    // Nivel de batería (Battery Status API, solo Chromium).
    navigator.getBattery?.().then((b) => setBateria(Math.round(b.level * 100))).catch(() => {});
    return () => window.removeEventListener('beforeinstallprompt', alPoderInstalar);
  }, []);

  if (!prefs) return null;

  function cambiar(campo, valor) {
    const nuevas = { ...prefs, [campo]: valor };
    setPrefs(nuevas);
    guardarPreferencias(nuevas);
  }

  async function activarNotificaciones() {
    const p = await pedirPermiso();
    setPermiso(p);
    setMensaje(p === 'granted' ? { tipo: 'exito', texto: 'Notificaciones activadas.' } : { tipo: 'error', texto: 'Permiso no concedido.' });
  }

  async function probarLocal() {
    const ok = await notificarLocal('Prueba de StockFácil', 'Así se verán las alertas de existencia baja.', '/home');
    setMensaje(ok ? { tipo: 'exito', texto: 'Notificación local enviada.' } : { tipo: 'error', texto: 'Activa primero las notificaciones.' });
  }

  async function activarPush() {
    const r = await suscribirPush().catch((e) => ({ ok: false, error: e.message }));
    setMensaje(r.ok ? { tipo: 'exito', texto: 'Dispositivo suscrito a notificaciones push.' } : { tipo: 'error', texto: r.error });
  }

  async function probarPush() {
    const r = await fetch('/api/push/test', { method: 'POST' }).then((x) => x.json()).catch(() => ({ ok: false, error: 'Sin conexión' }));
    setMensaje(r.ok ? { tipo: 'exito', texto: `Push enviado a ${r.enviados} dispositivo(s).` } : { tipo: 'error', texto: r.error });
  }

  async function recargarDatos() {
    try {
      const p = await descargarCatalogo();
      setMensaje({ tipo: 'exito', texto: `Catálogo actualizado (${p.length} productos).` });
    } catch {
      setMensaje({ tipo: 'error', texto: 'No se pudo descargar; revisa la conexión.' });
    }
  }

  async function borrarDatos() {
    await reemplazarProductos([]);
    localStorage.removeItem('sf-ultima-sync');
    setMensaje({ tipo: 'aviso', texto: 'Catálogo local borrado. Los movimientos pendientes se conservan.' });
  }

  return (
    <>
      <h1>Ajustes</h1>

      <h2>Preferencias (guardadas en el dispositivo)</h2>
      <div className="panel">
        <label>
          Nombre de usuario
          <input value={prefs.usuario} onChange={(e) => cambiar('usuario', e.target.value)} />
        </label>
        <label>
          Sucursal
          <input value={prefs.sucursal} onChange={(e) => cambiar('sucursal', e.target.value)} />
        </label>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 400 }}>
          <input type="checkbox" checked={prefs.vibracion} onChange={(e) => cambiar('vibracion', e.target.checked)} />
          Vibrar al escanear y al guardar
        </label>
      </div>

      <h2>Notificaciones</h2>
      <div className="panel">
        <span>Permiso actual: <strong>{permiso}</strong></span>
        <div className="fila">
          <button onClick={activarNotificaciones}>Activar notificaciones</button>
          <button className="sec" onClick={probarLocal}>Probar notificación local</button>
        </div>
        <div className="fila">
          <button className="sec" onClick={activarPush}>Suscribirse a push</button>
          <button className="sec" onClick={probarPush}>Enviar push de prueba</button>
        </div>
        <small style={{ color: 'var(--gris)' }}>
          En iPhone las notificaciones solo funcionan con la app instalada en la pantalla de inicio (iOS 16.4 o posterior).
        </small>
      </div>

      <h2>Datos y aplicación</h2>
      <div className="panel">
        <div className="fila">
          <button className="sec" onClick={recargarDatos}>Descargar catálogo</button>
          <button className="sec" onClick={borrarDatos}>Borrar catálogo local</button>
          {instalador && (
            <button onClick={async () => { instalador.prompt(); await instalador.userChoice; setInstalador(null); }}>
              Instalar app
            </button>
          )}
        </div>
        {bateria !== null && <small>Batería del dispositivo: {bateria}%</small>}
      </div>

      {mensaje && <div className={mensaje.tipo} style={{ marginTop: 16 }}>{mensaje.texto}</div>}
    </>
  );
}
