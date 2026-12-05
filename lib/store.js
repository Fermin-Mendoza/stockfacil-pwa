// Almacén de datos REMOTOS (lado del servidor).
// Para la demostración los datos viven en memoria del servidor, sembrados desde
// data/productos.json. En producción esta capa se reemplaza por una base de datos
// (por ejemplo Supabase/PostgreSQL) sin cambiar las rutas de la API.
import semilla from '../data/productos.json';

const g = globalThis;
if (!g.__stockfacil) {
  g.__stockfacil = {
    productos: semilla.map((p) => ({ ...p })),
    movimientos: [],
    suscripcionesPush: [],
  };
}
const db = g.__stockfacil;

export function listarProductos({ q, categoria } = {}) {
  let lista = db.productos;
  if (q) {
    const t = q.toLowerCase();
    lista = lista.filter((p) => p.nombre.toLowerCase().includes(t) || p.clave.includes(t));
  }
  if (categoria) lista = lista.filter((p) => p.categoria === categoria);
  return lista;
}

export function obtenerProducto(id) {
  return db.productos.find((p) => p.id === Number(id)) || null;
}

export function categorias() {
  return [...new Set(db.productos.map((p) => p.categoria))];
}

export function movimientosDe(productoId) {
  return db.movimientos.filter((m) => m.productoId === Number(productoId)).slice(-20).reverse();
}

// Aplica una entrada o salida. Es idempotente por "uid" para que la
// sincronización offline no duplique movimientos si se reenvían.
export function registrarMovimiento({ uid, productoId, tipo, cantidad, usuario, ubicacion, fecha }) {
  if (uid && db.movimientos.some((m) => m.uid === uid)) {
    return { ok: true, duplicado: true, producto: obtenerProducto(productoId) };
  }
  const producto = obtenerProducto(productoId);
  if (!producto) return { ok: false, error: 'Producto no encontrado' };
  const n = Number(cantidad);
  if (!Number.isInteger(n) || n <= 0) return { ok: false, error: 'Cantidad inválida' };
  if (tipo === 'salida' && n > producto.existencia) {
    return { ok: false, error: 'Existencia insuficiente' };
  }
  producto.existencia += tipo === 'entrada' ? n : -n;
  const mov = {
    uid: uid || crypto.randomUUID(),
    productoId: producto.id,
    tipo,
    cantidad: n,
    usuario: usuario || 'empleado',
    ubicacion: ubicacion || null,
    fecha: fecha || new Date().toISOString(),
  };
  db.movimientos.push(mov);
  return { ok: true, movimiento: mov, producto, bajoMinimo: producto.existencia <= producto.minimo };
}

export function guardarSuscripcion(sub) {
  if (!db.suscripcionesPush.some((s) => s.endpoint === sub.endpoint)) db.suscripcionesPush.push(sub);
  return db.suscripcionesPush.length;
}

export function suscripciones() {
  return db.suscripcionesPush;
}

export function quitarSuscripcion(endpoint) {
  db.suscripcionesPush = db.suscripcionesPush.filter((s) => s.endpoint !== endpoint);
}
