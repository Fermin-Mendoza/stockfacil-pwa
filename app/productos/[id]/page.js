// DETALLE DE PRODUCTO (vista SSR con ruta dinámica).
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { obtenerProducto, movimientosDe } from '@/lib/store';

export const dynamic = 'force-dynamic';

const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

export async function generateMetadata({ params }) {
  const { id } = await params;
  const p = obtenerProducto(id);
  return { title: p ? `${p.nombre} · StockFácil` : 'Producto no encontrado' };
}

export default async function DetalleProducto({ params }) {
  const { id } = await params;
  const p = obtenerProducto(id);
  if (!p) notFound();
  const movs = movimientosDe(p.id);
  const bajo = p.existencia <= p.minimo;

  return (
    <>
      <p><Link href="/productos">← Catálogo</Link></p>
      <h1>{p.nombre}</h1>
      <p className="sub">
        <span className="chip info">SSR</span> {p.categoria} · Clave {p.clave}
      </p>

      <div className="tarjetas">
        <div className="tarjeta">
          <div className="num" style={{ color: bajo ? 'var(--rojo)' : undefined }}>{p.existencia}</div>
          <div className="etq">Existencia (mínimo {p.minimo})</div>
        </div>
        <div className="tarjeta">
          <div className="num">{moneda.format(p.precio)}</div>
          <div className="etq">Precio de venta</div>
        </div>
      </div>

      <div className="fila" style={{ marginTop: 16 }}>
        <Link className="boton" href={`/movimientos?producto=${p.id}&tipo=entrada`}>Registrar entrada</Link>
        <Link className="boton sec" href={`/movimientos?producto=${p.id}&tipo=salida`}>Registrar salida</Link>
      </div>

      <h2>Últimos movimientos</h2>
      {movs.length === 0 ? (
        <p className="sub">Sin movimientos registrados en el servidor.</p>
      ) : (
        <ul className="lista">
          {movs.map((m) => (
            <li key={m.uid}>
              <span>
                <strong>{m.tipo === 'entrada' ? '+' : '−'}{m.cantidad}</strong> {m.tipo} · {m.usuario}
                <br />
                <small>
                  {new Date(m.fecha).toLocaleString('es-MX', { timeZone: 'America/Mexico_City' })}
                  {m.ubicacion && ` · 📍 ${m.ubicacion.lat.toFixed(4)}, ${m.ubicacion.lng.toFixed(4)}`}
                </small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
