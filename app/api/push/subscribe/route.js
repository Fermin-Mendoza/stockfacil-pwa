// Guarda la suscripción push del navegador.
import { guardarSuscripcion } from '@/lib/store';
import { pushConfigurado } from '@/lib/push';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  if (!pushConfigurado) {
    return Response.json({ ok: false, error: 'El servidor no tiene llaves VAPID configuradas' }, { status: 501 });
  }
  const sub = await request.json().catch(() => null);
  if (!sub?.endpoint) return Response.json({ ok: false, error: 'Suscripción inválida' }, { status: 400 });
  const total = guardarSuscripcion(sub);
  return Response.json({ ok: true, total });
}
