// Página de respaldo que el service worker muestra cuando no hay conexión
// y la página solicitada no está en caché. Se genera estáticamente en la compilación.
import Link from 'next/link';

export const metadata = { title: 'Sin conexión · StockFácil' };

export default function Offline() {
  return (
    <div className="panel" style={{ marginTop: 32, textAlign: 'center' }}>
      <h1>Sin conexión</h1>
      <p>Esta página necesita internet y aún no se ha guardado en el dispositivo.</p>
      <p className="sub">Puedes seguir consultando existencias y registrando movimientos; se enviarán al volver la conexión.</p>
      <div className="fila" style={{ justifyContent: 'center' }}>
        <Link className="boton" href="/home">Ir al inicio</Link>
        <Link className="boton sec" href="/movimientos">Registrar movimiento</Link>
      </div>
    </div>
  );
}
