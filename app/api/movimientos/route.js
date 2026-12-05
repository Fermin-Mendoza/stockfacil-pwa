// API REMOTA: registrar entradas y salidas.
// Si un producto queda en su mínimo se envía una notificación push a los suscritos.
import { registrarMovimiento } from '@/lib/store';
import { enviarATodos } from '@/lib/push';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  const datos = await request.json().catch(() => null);
  if (!datos) return Response.json({ ok: false, error: 'JSON inválido' }, { status: 400 });

  const r = registrarMovimiento(datos);
  if (!r.ok) return Response.json(r, { status: 422 });

  if (r.bajoMinimo && !r.duplicado) {
    await enviarATodos({
      title: 'Existencia baja',
      body: `${r.producto.nombre}: quedan ${r.producto.existencia} (mínimo ${r.producto.minimo})`,
      url: `/productos/${r.producto.id}`,
    });
  }
  return Response.json(r, { status: 201 });
}
