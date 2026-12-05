// Sincronización entre datos LOCALES, REMOTOS y OFFLINE.
import { todos, guardar, borrar, reemplazarProductos, obtener } from './localdb';
import { notificarLocal } from './notify';

// Descarga el catálogo remoto y lo guarda en IndexedDB.
export async function descargarCatalogo() {
  const res = await fetch('/api/productos', { cache: 'no-store' });
  if (!res.ok) throw new Error('No se pudo descargar el catálogo');
  const { productos, actualizado } = await res.json();
  await reemplazarProductos(productos);
  try {
    localStorage.setItem('sf-ultima-sync', actualizado);
  } catch {}
  return productos;
}

// Registra un movimiento: si hay red se envía al servidor; si no, se guarda en la cola.
export async function registrar(mov) {
  const registro = { uid: crypto.randomUUID(), fecha: new Date().toISOString(), ...mov };

  // Actualización optimista de la copia local para que la UI refleje el cambio.
  const p = await obtener('productos', registro.productoId);
  if (p) {
    p.existencia += registro.tipo === 'entrada' ? registro.cantidad : -registro.cantidad;
    await guardar('productos', p);
  }

  if (navigator.onLine) {
    try {
      return await enviar(registro);
    } catch {
      // Falló la red a pesar de onLine: se encola.
    }
  }
  await guardar('cola', registro);
  await pedirSyncEnSegundoPlano();
  return { ok: true, offline: true, registro };
}

async function enviar(registro) {
  const res = await fetch('/api/movimientos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(registro),
  });
  const r = await res.json();
  if (res.status >= 500) throw new Error('Error del servidor');
  if (r.ok) {
    await guardar('historial', { ...registro, enviado: true });
    if (r.producto) await guardar('productos', r.producto);
    if (r.bajoMinimo) {
      notificarLocal('Existencia baja', `${r.producto.nombre}: quedan ${r.producto.existencia} (mínimo ${r.producto.minimo})`, `/productos/${r.producto.id}`);
    }
  }
  return r;
}

// Envía todo lo que quedó pendiente en la cola.
export async function sincronizarCola() {
  const pendientes = await todos('cola');
  let enviados = 0;
  for (const reg of pendientes) {
    try {
      const r = await enviar(reg);
      // Si el servidor lo rechaza (p. ej. existencia insuficiente) también sale de la cola.
      await borrar('cola', reg.uid);
      if (r.ok) enviados++;
    } catch {
      break; // sin red: se intenta después
    }
  }
  if (enviados > 0) {
    await descargarCatalogo().catch(() => {});
    notificarLocal('Sincronización completa', `${enviados} movimiento(s) enviados al servidor.`, '/movimientos');
  }
  return enviados;
}

// Background Sync: el service worker reintenta aunque se cierre la pestaña
// (Chrome/Edge/Android). En otros navegadores se usa el evento "online".
async function pedirSyncEnSegundoPlano() {
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg && 'sync' in reg) await reg.sync.register('sync-movimientos');
  } catch {}
}
