'use client';
// ESCÁNER DE CÓDIGO DE BARRAS (elementos físicos del dispositivo).
// - Cámara trasera con getUserMedia (Media Capture and Streams API).
// - Lectura de códigos con BarcodeDetector (Shape Detection API; Chrome/Edge en Android).
// - Linterna (torch) de la cámara, si el dispositivo la expone.
// - Vibración al detectar un código.
// Si el navegador no tiene BarcodeDetector se puede escribir la clave a mano.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { todos, leerPreferencias } from '@/lib/localdb';

export default function Escanear() {
  const video = useRef(null);
  const flujo = useRef(null);
  const intervalo = useRef(null);
  const [estado, setEstado] = useState('inactivo'); // inactivo | camara | encontrado | error
  const [error, setError] = useState('');
  const [soportaDetector, setSoportaDetector] = useState(true);
  const [linterna, setLinterna] = useState({ disponible: false, encendida: false });
  const [manual, setManual] = useState('');
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    setSoportaDetector('BarcodeDetector' in window);
    return detener;
  }, []);

  function detener() {
    clearInterval(intervalo.current);
    flujo.current?.getTracks().forEach((t) => t.stop());
    flujo.current = null;
  }

  async function buscar(clave) {
    const productos = await todos('productos');
    const p = productos.find((x) => x.clave === clave.trim());
    setResultado({ clave, producto: p || null });
    setEstado('encontrado');
    if (leerPreferencias().vibracion && 'vibrate' in navigator) navigator.vibrate(p ? 200 : [100, 80, 100, 80, 100]);
  }

  async function iniciarCamara() {
    setError('');
    setResultado(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setEstado('error');
      return setError('Este navegador no permite usar la cámara. Usa HTTPS o escribe la clave a mano.');
    }
    try {
      flujo.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
        audio: false,
      });
      video.current.srcObject = flujo.current;
      await video.current.play();
      setEstado('camara');

      const pista = flujo.current.getVideoTracks()[0];
      const capacidades = pista.getCapabilities?.() || {};
      setLinterna({ disponible: Boolean(capacidades.torch), encendida: false });

      if ('BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'code_128', 'qr_code'] });
        intervalo.current = setInterval(async () => {
          try {
            const codigos = await detector.detect(video.current);
            if (codigos.length) {
              detener();
              buscar(codigos[0].rawValue);
            }
          } catch {}
        }, 300);
      }
    } catch (e) {
      setEstado('error');
      setError(e.name === 'NotAllowedError' ? 'Permiso de cámara denegado.' : 'No se pudo abrir la cámara.');
    }
  }

  async function alternarLinterna() {
    const pista = flujo.current?.getVideoTracks()[0];
    if (!pista) return;
    const encendida = !linterna.encendida;
    await pista.applyConstraints({ advanced: [{ torch: encendida }] }).catch(() => {});
    setLinterna({ ...linterna, encendida });
  }

  return (
    <>
      <h1>Escanear producto</h1>
      <p className="sub">Apunta la cámara al código de barras de la etiqueta.</p>

      {!soportaDetector && (
        <p className="aviso">
          Este navegador no tiene lector de códigos integrado (BarcodeDetector). Puedes ver la cámara, pero
          escribe la clave abajo. En Android con Chrome la lectura es automática.
        </p>
      )}

      <div className="panel">
        <video ref={video} className="camara" playsInline muted hidden={estado !== 'camara'} />
        <div className="fila">
          {estado !== 'camara' ? (
            <button onClick={iniciarCamara}>📷 Abrir cámara</button>
          ) : (
            <button className="sec" onClick={() => { detener(); setEstado('inactivo'); }}>Cerrar cámara</button>
          )}
          {estado === 'camara' && linterna.disponible && (
            <button className="sec" onClick={alternarLinterna}>{linterna.encendida ? '🔦 Apagar linterna' : '🔦 Encender linterna'}</button>
          )}
        </div>
        {error && <div className="error">{error}</div>}

        <form onSubmit={(e) => { e.preventDefault(); manual && buscar(manual); }} className="fila" style={{ display: 'flex', border: 0, padding: 0 }}>
          <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Clave manual, p. ej. 7501000000073" inputMode="numeric" style={{ flex: 1 }} />
          <button className="sec">Buscar</button>
        </form>
      </div>

      {resultado && (
        <div className="panel" style={{ marginTop: 16 }}>
          {resultado.producto ? (
            <>
              <div className="exito">Código {resultado.clave} encontrado</div>
              <strong>{resultado.producto.nombre}</strong>
              <span>Existencia: {resultado.producto.existencia} (mínimo {resultado.producto.minimo})</span>
              <div className="fila">
                <Link className="boton" href={`/movimientos?producto=${resultado.producto.id}&tipo=salida`}>Registrar salida</Link>
                <Link className="boton sec" href={`/movimientos?producto=${resultado.producto.id}&tipo=entrada`}>Registrar entrada</Link>
                <Link className="boton sec" href={`/productos/${resultado.producto.id}`}>Ver detalle</Link>
              </div>
            </>
          ) : (
            <div className="error">El código {resultado.clave} no corresponde a ningún producto.</div>
          )}
        </div>
      )}
    </>
  );
}
