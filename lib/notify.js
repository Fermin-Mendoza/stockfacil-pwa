// NOTIFICACIONES del lado del cliente.
//  - Locales: las muestra el service worker con showNotification (funcionan sin servidor).
//  - Push: el navegador se suscribe con la llave pública VAPID y el servidor las envía.

export function soportaNotificaciones() {
  return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;
}

export async function pedirPermiso() {
  if (!soportaNotificaciones()) return 'no-soportado';
  if (Notification.permission === 'granted') return 'granted';
  return Notification.requestPermission();
}

export async function notificarLocal(titulo, cuerpo, url = '/home') {
  if (!soportaNotificaciones() || Notification.permission !== 'granted') return false;
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification(titulo, {
    body: cuerpo,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    data: { url },
    vibrate: [100, 50, 100],
  });
  return true;
}

function base64AUint8(base64) {
  const relleno = '='.repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + relleno).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export async function suscribirPush() {
  const llave = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!llave) return { ok: false, error: 'Falta NEXT_PUBLIC_VAPID_PUBLIC_KEY (ver README)' };
  if ((await pedirPermiso()) !== 'granted') return { ok: false, error: 'Permiso de notificaciones denegado' };
  const reg = await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64AUint8(llave) }));
  const res = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sub),
  });
  return res.json();
}
