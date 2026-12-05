// Envío de notificaciones PUSH desde el servidor (Web Push + llaves VAPID).
// Si no hay llaves configuradas, el envío se omite y la app sigue usando
// notificaciones locales.
import webpush from 'web-push';
import { suscripciones, quitarSuscripcion } from './store';

const PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const PRIVATE = process.env.VAPID_PRIVATE_KEY;
const SUBJECT = process.env.VAPID_SUBJECT || 'mailto:equipo@stockfacil.mx';

export const pushConfigurado = Boolean(PUBLIC && PRIVATE);
if (pushConfigurado) webpush.setVapidDetails(SUBJECT, PUBLIC, PRIVATE);

export async function enviarATodos(payload) {
  if (!pushConfigurado) return { enviados: 0, motivo: 'VAPID no configurado' };
  let enviados = 0;
  await Promise.all(
    suscripciones().map(async (sub) => {
      try {
        await webpush.sendNotification(sub, JSON.stringify(payload));
        enviados++;
      } catch (err) {
        // 404/410: la suscripción ya no existe en el navegador.
        if (err.statusCode === 404 || err.statusCode === 410) quitarSuscripcion(sub.endpoint);
      }
    })
  );
  return { enviados };
}
