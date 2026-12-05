// CATÁLOGO DE PRODUCTOS (vista generada del lado del SERVIDOR, SSR).
// Next.js ejecuta este componente en el servidor en cada petición, consulta los
// datos remotos y envía al navegador el HTML ya armado. La búsqueda funciona
// incluso con JavaScript desactivado porque es un formulario GET normal.
import Link from 'next/link';
import { listarProductos, categorias } from '@/lib/store';

export const dynamic = 'force-dynamic'; // obliga a renderizar en cada petición

export const metadata = { title: 'Productos · StockFácil' };

const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

export default async function Productos({ searchParams }) {
  const { q = '', categoria = '' } = await searchParams;
  const productos = listarProductos({ q: q || undefined, categoria: categoria || undefined });
  const generado = new Date().toLocaleString('es-MX', { timeZone: 'America/Mexico_City' });

  return (
    <>
      <h1>Catálogo de productos</h1>
      <p className="sub">
        <span className="chip info">SSR</span> Generado en el servidor el {generado}
      </p>

      <form method="GET" action="/productos" className="fila" style={{ display: 'flex' }}>
        <input name="q" defaultValue={q} placeholder="Buscar por nombre o clave" style={{ flex: 1, minWidth: 160 }} />
        <select name="categoria" defaultValue={categoria}>
          <option value="">Todas las categorías</option>
          {categorias().map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button type="submit">Buscar</button>
      </form>

      <p className="sub" style={{ marginTop: 12 }}>{productos.length} producto(s)</p>
      <table>
        <thead>
          <tr>
            <th>Producto</th>
            <th>Precio</th>
            <th>Existencia</th>
          </tr>
        </thead>
        <tbody>
          {productos.map((p) => (
            <tr key={p.id} className={p.existencia <= p.minimo ? 'bajo' : ''}>
              <td>
                <Link href={`/productos/${p.id}`}>{p.nombre}</Link>
                <br />
                <small style={{ color: 'var(--gris)' }}>{p.categoria} · {p.clave}</small>
              </td>
              <td>{moneda.format(p.precio)}</td>
              <td>
                {p.existencia}{' '}
                {p.existencia <= p.minimo && <span className="chip alerta">mínimo</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
