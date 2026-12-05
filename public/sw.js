/* Service worker de StockFácil.
 * - Precarga del "app shell" para abrir la app sin conexión.
 * - Estrategias de caché por tipo de recurso.
 * - Notificaciones push y clic en notificaciones.
 * - Background Sync de los movimientos guardados sin conexión.
 */
const VERSION = 'v1.0.0';
const CACHE_SHELL = `sf-shell-${VERSION}`;
const CACHE_PAGINAS = `sf-paginas-${VERSION}`;
const CACHE_ESTATICOS = `sf-estaticos-${VERSION}`;
const CACHE_API = `sf-api-${VERSION}`;

const SHELL = [
  '/',
  '/home',
  '/movimientos',
  '/escanear',
  '/ajustes',
  '/offline',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

// Además de las páginas del shell, guarda los JS y CSS de Next.js que esas
// páginas necesitan; sin ellos la página se vería pero no funcionaría offline.
async function precargarRecursosDeNext() {
  const shell = await caches.open(CACHE_SHELL);
  const estaticos = await caches.open(CACHE_ESTATICOS);
  const urls = new Set();
  for (const ruta of SHELL.filter((r) => !r.includes('.'))) {
    const res = await shell.match(ruta);
    if (!res) continue;
    const html = await res.text();
    for (const m of html.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)) urls.add(m[0]);
  }
  await Promise.all([...urls].map((u) => estaticos.add(u).catch(() => {})));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_SHELL)
      .then((c) => c.addAll(SHELL))
      .then(precargarRecursosDeNext)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const vigentes = [CACHE_SHELL, CACHE_PAGINAS, CACHE_ESTATICOS, CACHE_API];
  event.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((k) => !vigentes.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Red primero; si falla, caché. Guarda la respuesta buena para la próxima vez.
async function redPrimero(request, nombreCache) {
  const cache = await caches.open(nombreCache);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put(request, res.clone());
    return res;
  } catch {
    const enCache = (await cache.match(request)) || (await caches.match(request, { ignoreSearch: true }));
    if (enCache) return enCache;
    throw new Error('sin-red');
  }
}

// Caché primero; para archivos con hash que nunca cambian (/_next/static).
async function cachePrimero(request) {
  const enCache = await caches.match(request);
  if (enCache) return enCache;
  const res = await fetch(request);
  if (res.ok) (await caches.open(CACHE_ESTATICOS)).put(request, res.clone());
  return res;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Navegación entre páginas (incluye las vistas SSR): red primero, luego caché, luego /offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      redPrimero(request, CACHE_PAGINAS).catch(async () => (await caches.match('/offline')) || Response.error())
    );
    return;
  }

  // Datos remotos de solo lectura: red primero con respaldo en caché.
  if (url.pathname.startsWith('/api/productos')) {
    event.respondWith(
      redPrimero(request, CACHE_API).catch(
        () => new Response(JSON.stringify({ productos: [], offline: true }), { headers: { 'Content-Type': 'application/json' } })
      )
    );
    return;
  }

  // JS, CSS, fuentes e imágenes generadas por Next.js.
  if (url.pathname.startsWith('/_next/static') || url.pathname.startsWith('/icons/')) {
    event.respondWith(cachePrimero(request));
    return;
  }

  // Datos RSC de Next.js para navegación del lado del cliente.
  if (url.searchParams.has('_rsc')) {
    event.respondWith(redPrimero(request, CACHE_PAGINAS).catch(() => Response.error()));
  }
});

/* ---------- Notificaciones push ---------- */
self.addEventListener('push', (event) => {
  let datos = { title: 'StockFácil', body: 'Tienes una notificación nueva.', url: '/home' };
  try {
    datos = { ...datos, ...event.data.json() };
  } catch {}
  event.waitUntil(
    self.registration.showNotification(datos.title, {
      body: datos.body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: datos.url },
      vibrate: [100, 50, 100],
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const destino = event.notification.data?.url || '/home';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => {
      for (const v of ventanas) {
        if ('focus' in v) {
          v.navigate(destino);
          return v.focus();
        }
      }
      return self.clients.openWindow(destino);
    })
  );
});

/* ---------- Background Sync de la cola offline ---------- */
function abrirDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('stockfacil', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      ['productos', 'cola', 'historial'].forEach((n) => {
        if (!db.objectStoreNames.contains(n)) db.createObjectStore(n, { keyPath: n === 'productos' ? 'id' : 'uid' });
      });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function op(db, almacen, modo, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(almacen, modo);
    const r = fn(t.objectStore(almacen));
    t.oncomplete = () => resolve(r?.result);
    t.onerror = () => reject(t.error);
  });
}

async function enviarCola() {
  const db = await abrirDB();
  const pendientes = await op(db, 'cola', 'readonly', (s) => s.getAll());
  let enviados = 0;
  for (const reg of pendientes) {
    const res = await fetch('/api/movimientos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reg),
    }); // si no hay red lanza error y el navegador reintenta el sync más tarde
    if (res.status < 500) {
      await op(db, 'cola', 'readwrite', (s) => s.delete(reg.uid));
      if (res.ok) {
        enviados++;
        await op(db, 'historial', 'readwrite', (s) => s.put({ ...reg, enviado: true }));
      }
    }
  }
  if (enviados > 0) {
    await self.registration.showNotification('Sincronización completa', {
      body: `${enviados} movimiento(s) enviados al servidor.`,
      icon: '/icons/icon-192.png',
      data: { url: '/movimientos' },
    });
    const ventanas = await self.clients.matchAll();
    ventanas.forEach((v) => v.postMessage({ tipo: 'sync-completo', enviados }));
  }
}

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-movimientos') event.waitUntil(enviarCola());
});
