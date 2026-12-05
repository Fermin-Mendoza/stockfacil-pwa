'use client';
// REGISTRO DE MOVIMIENTOS (vista del CLIENTE).
// - Lee el catálogo de IndexedDB (funciona sin conexión).
// - Si no hay red, guarda el movimiento en la cola offline y lo envía después.
// - Usa el GPS del dispositivo (Geolocation API) para registrar dónde se hizo.
// - Usa el motor de vibración (Vibration API) para confirmar.
import { useEffect, useState } from 'react';
import { todos, leerPreferencias } from '@/lib/localdb';
import { registrar, sincronizarCola } from '@/lib/sync';
import EstadoConexion, { useEnLinea } from '@/components/EstadoConexion';

function obtenerUbicacion() {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, precision: Math.round(pos.coords.accuracy) }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  });
}

export default function Movimientos() {
  const enLinea = useEnLinea();
  const [productos, setProductos] = useState([]);
  const [cola, setCola] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [form, setForm] = useState({ productoId: '', tipo: 'salida', cantidad: 1, gps: false });
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function cargar() {
    const [p, c, h] = await Promise.all([todos('productos'), todos('cola'), todos('historial')]);
    setProductos(p.sort((a, b) => a.nombre.localeCompare(b.nombre)));
    setCola(c);
    setHistorial(h.sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 10));
  }

  useEffect(() => {
    // Lee ?producto=&tipo= para llegar con el formulario precargado (desde Escanear o Home).
    const qs = new URLSearchParams(window.location.search);
    setForm((f) => ({ ...f, productoId: qs.get('producto') || '', tipo: qs.get('tipo') || f.tipo }));
    cargar();
    const alMensaje = (e) => e.data?.tipo === 'sync-completo' && cargar();
    navigator.serviceWorker?.addEventListener('message', alMensaje);
    return () => navigator.serviceWorker?.removeEventListener('message', alMensaje);
  }, []);

  const producto = productos.find((p) => p.id === Number(form.productoId));

  async function enviar(e) {
    e.preventDefault();
    if (!producto) return setMensaje({ tipo: 'error', texto: 'Elige un producto.' });
    const cantidad = Number(form.cantidad);
    if (form.tipo === 'salida' && cantidad > producto.existencia) {
      return setMensaje({ tipo: 'error', texto: `Existencia insuficiente: solo hay ${producto.existencia}.` });
    }
    setEnviando(true);
    const ubicacion = form.gps ? await obtenerUbicacion() : null;
    const r = await registrar({
      productoId: producto.id,
      tipo: form.tipo,
      cantidad,
      usuario: leerPreferencias().usuario,
      ubicacion,
    });
    setEnviando(false);

    if (leerPreferencias().vibracion && 'vibrate' in navigator) navigator.vibrate(r.ok ? 120 : [80, 60, 80]);

    if (!r.ok) setMensaje({ tipo: 'error', texto: r.error || 'No se pudo registrar.' });
    else if (r.offline) setMensaje({ tipo: 'aviso', texto: 'Sin conexión: el movimiento se guardó en el dispositivo y se enviará al volver la red.' });
    else setMensaje({ tipo: 'exito', texto: `Movimiento registrado. Existencia actual: ${r.producto.existencia}.` });
    if (form.gps && !ubicacion) setMensaje((m) => ({ ...m, texto: `${m.texto} (No se obtuvo la ubicación.)` }));

    setForm((f) => ({ ...f, cantidad: 1 }));
    cargar();
  }

  async function sincronizarAhora() {
    const n = await sincronizarCola();
    setMensaje({ tipo: n ? 'exito' : 'aviso', texto: n ? `${n} movimiento(s) enviados.` : 'No se pudo enviar; revisa la conexión.' });
    cargar();
  }

  return (
    <>
      <div className="fila" style={{ justifyContent: 'space-between' }}>
        <h1>Registrar movimiento</h1>
        <EstadoConexion />
      </div>
      <p className="sub"><span className="chip info">CSR</span> Funciona con y sin conexión.</p>

      <form onSubmit={enviar}>
        <label>
          Producto
          <select value={form.productoId} onChange={(e) => setForm({ ...form, productoId: e.target.value })} required>
            <option value="">Selecciona…</option>
            {productos.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre} (hay {p.existencia})</option>
            ))}
          </select>
        </label>
        <div className="fila">
          <label style={{ flex: 1 }}>
            Tipo
            <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
              <option value="salida">Salida (venta o consumo)</option>
              <option value="entrada">Entrada (compra o surtido)</option>
            </select>
          </label>
          <label style={{ width: 120 }}>
            Cantidad
            <input type="number" min="1" step="1" value={form.cantidad} onChange={(e) => setForm({ ...form, cantidad: e.target.value })} required />
          </label>
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 400 }}>
          <input type="checkbox" checked={form.gps} onChange={(e) => setForm({ ...form, gps: e.target.checked })} />
          Adjuntar mi ubicación (GPS)
        </label>
        <button disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar movimiento'}</button>
        {mensaje && <div className={mensaje.tipo}>{mensaje.texto}</div>}
      </form>

      <h2>Pendientes de sincronizar ({cola.length})</h2>
      {cola.length === 0 ? (
        <p className="sub">No hay movimientos pendientes.</p>
      ) : (
        <>
          <ul className="lista">
            {cola.map((m) => (
              <li key={m.uid}>
                <span>{m.tipo === 'entrada' ? '+' : '−'}{m.cantidad} · {productos.find((p) => p.id === m.productoId)?.nombre}</span>
                <span className="chip alerta">offline</span>
              </li>
            ))}
          </ul>
          <button className="sec" onClick={sincronizarAhora} disabled={!enLinea}>Sincronizar ahora</button>
        </>
      )}

      <h2>Enviados desde este dispositivo</h2>
      {historial.length === 0 ? (
        <p className="sub">Aún no hay movimientos enviados.</p>
      ) : (
        <ul className="lista">
          {historial.map((m) => (
            <li key={m.uid}>
              <span>
                {m.tipo === 'entrada' ? '+' : '−'}{m.cantidad} · {productos.find((p) => p.id === m.productoId)?.nombre}
                <br />
                <small>{new Date(m.fecha).toLocaleString('es-MX')}{m.ubicacion && ' · 📍 con ubicación'}</small>
              </span>
              <span className="chip ok">enviado</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
