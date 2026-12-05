// Datos LOCALES en el navegador con IndexedDB (sin dependencias externas).
// Almacenes:
//   productos  -> copia local del catálogo remoto (permite consultar sin conexión)
//   cola       -> movimientos registrados sin conexión, pendientes de enviar
//   historial  -> movimientos ya enviados (bitácora del dispositivo)
// public/sw.js usa el mismo nombre y versión de base de datos para leer la cola.
export const DB_NOMBRE = 'stockfacil';
export const DB_VERSION = 1;

function abrir() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NOMBRE, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('productos')) db.createObjectStore('productos', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('cola')) db.createObjectStore('cola', { keyPath: 'uid' });
      if (!db.objectStoreNames.contains('historial')) db.createObjectStore('historial', { keyPath: 'uid' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(almacen, modo, fn) {
  const db = await abrir();
  return new Promise((resolve, reject) => {
    const t = db.transaction(almacen, modo);
    const store = t.objectStore(almacen);
    const resultado = fn(store);
    t.oncomplete = () => resolve(resultado?.result ?? resultado);
    t.onerror = () => reject(t.error);
  });
}

export const todos = (almacen) => tx(almacen, 'readonly', (s) => s.getAll());
export const obtener = (almacen, clave) => tx(almacen, 'readonly', (s) => s.get(clave));
export const guardar = (almacen, valor) => tx(almacen, 'readwrite', (s) => s.put(valor));
export const borrar = (almacen, clave) => tx(almacen, 'readwrite', (s) => s.delete(clave));

export async function reemplazarProductos(lista) {
  return tx('productos', 'readwrite', (s) => {
    s.clear();
    lista.forEach((p) => s.put(p));
  });
}

// Preferencias simples del usuario en localStorage.
export function leerPreferencias() {
  try {
    return { usuario: 'empleado', sucursal: 'Matriz', vibracion: true, ...JSON.parse(localStorage.getItem('sf-prefs') || '{}') };
  } catch {
    return { usuario: 'empleado', sucursal: 'Matriz', vibracion: true };
  }
}

export function guardarPreferencias(prefs) {
  try {
    localStorage.setItem('sf-prefs', JSON.stringify(prefs));
  } catch {}
}
