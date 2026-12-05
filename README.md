# StockFácil · PWA de inventario

Aplicación web progresiva (PWA) de control de inventario para **Ferretería El Tornillo** (caso de estudio).
Construida con **Next.js 15 (App Router)**, un **service worker** propio, **IndexedDB** y **Web Push**.

## Qué cubre cada requisito

| Requisito | Dónde está |
| --- | --- |
| Pantalla **Splash** | `app/page.js` (splash animado que prepara los datos) + `public/manifest.webmanifest` (splash del sistema al instalar) |
| Pantalla **Home** | `app/home/page.js` |
| Vistas del **cliente (CSR)** | `app/home`, `app/movimientos`, `app/escanear`, `app/ajustes` (`'use client'`) |
| Vistas del **servidor (SSR)** | `app/productos/page.js`, `app/productos/[id]/page.js` (`dynamic = 'force-dynamic'`) |
| Datos **locales** | `lib/localdb.js` (IndexedDB + localStorage) |
| Datos **remotos** | `app/api/*` + `lib/store.js` |
| Datos **offline** | `public/sw.js` (caché) + cola offline en IndexedDB + Background Sync (`lib/sync.js`) |
| **Notificaciones** | Locales: `lib/notify.js` · Push: `lib/push.js`, `app/api/push/*`, evento `push` en `public/sw.js` |
| **Elementos físicos** | Cámara + lector de códigos + linterna (`app/escanear`), GPS y vibración (`app/movimientos`), batería (`app/ajustes`) |

## Requisitos previos

- Node.js 18.18 o superior (probado con Node 22)
- npm

## Ejecutar en local

```bash
npm install
cp .env.example .env.local   # opcional: solo para notificaciones push
npm run vapid                 # genera las llaves; pégalas en .env.local
npm run build
npm start                     # http://localhost:3000
```

> El service worker y la cámara solo funcionan en `localhost` o con HTTPS.
> Para probar en el celular, publica en Vercel (HTTPS automático).

## Publicar en Vercel

1. Sube este repositorio a GitHub.
2. En Vercel: **Add New → Project → Import** el repositorio (preset: Next.js).
3. En **Settings → Environment Variables** agrega `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT`.
4. Despliega. Cada `push` a `main` vuelve a publicar.

## Cómo probar cada función

| Función | Prueba |
| --- | --- |
| Splash → Home | Abrir `/`; tras ~1.5 s pasa a `/home` |
| SSR | En `/productos` aparece la etiqueta "Generado en el servidor" con la hora del servidor; ver código fuente de la página: la tabla viene en el HTML |
| CSR | En `/home` la etiqueta "CSR"; los datos vienen de IndexedDB |
| Offline | DevTools → Network → Offline. Registrar una salida en `/movimientos`: queda "Pendiente". Volver a Online: se envía sola |
| Notificación local | `/ajustes` → Activar notificaciones → Probar notificación local |
| Notificación push | Con llaves VAPID: `/ajustes` → Suscribirse a push → Enviar push de prueba |
| Alerta automática | Registrar una salida que deje un producto en su mínimo (p. ej. "Apagador sencillo") |
| Cámara | `/escanear` → Abrir cámara (lectura automática en Chrome para Android). Códigos de prueba en `data/productos.json` |
| GPS + vibración | En `/movimientos` marcar "Adjuntar mi ubicación"; el detalle del producto muestra 📍 |
| Instalar | Chrome: ícono de instalar en la barra de direcciones o `/ajustes` → Instalar app. iPhone: Compartir → Agregar a inicio |

## Estructura

```
app/
  page.js                 Splash
  home/                   Home (CSR)
  productos/              Catálogo y detalle (SSR)
  movimientos/            Entradas y salidas (CSR, offline, GPS)
  escanear/               Cámara y lector de códigos (CSR)
  ajustes/                Preferencias, notificaciones, instalación
  offline/                Página de respaldo sin conexión
  api/                    API remota (productos, movimientos, push)
components/               Barra, estado de conexión, registro del SW
lib/                      store (servidor), localdb, sync, notify, push
public/sw.js              Service worker
public/manifest.webmanifest
data/productos.json       Datos semilla
```

## Limitaciones conocidas

- Los datos remotos viven en memoria del servidor para la demostración; se reinician al reiniciar el servidor.
  En producción se sustituye `lib/store.js` por una base de datos (p. ej. Supabase/PostgreSQL).
- `BarcodeDetector` solo existe en navegadores Chromium para Android y ChromeOS; en otros se escribe la clave a mano.
- En iPhone, las notificaciones push requieren iOS 16.4+ y la app instalada en la pantalla de inicio.
- Background Sync solo existe en Chromium; en otros navegadores la cola se envía al volver la conexión con la app abierta.
