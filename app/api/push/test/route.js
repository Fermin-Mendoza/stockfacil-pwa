// Envía una notificación push de prueba a todos los dispositivos suscritos.
import { enviarATodos, pushConfigurado } from '@/lib/push';

export const dynamic = 'force-dynamic';

export async function POST() {
  if (!pushConfigurado) {
    return Response.json({ ok: false, error: 'El servidor no tiene llaves VAPID configuradas' }, { status: 501 });
  }
  const r = await enviarATodos({
    title: 'StockFácil',
    body: 'Notificación push de prueba enviada desde el servidor.',
    url: '/home',
  });
  return Response.json({ ok: true, ...r });
}
