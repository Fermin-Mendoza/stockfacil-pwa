// API REMOTA: catálogo de productos.
import { listarProductos } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const productos = listarProductos({
    q: searchParams.get('q') || undefined,
    categoria: searchParams.get('categoria') || undefined,
  });
  return Response.json({ actualizado: new Date().toISOString(), productos });
}
