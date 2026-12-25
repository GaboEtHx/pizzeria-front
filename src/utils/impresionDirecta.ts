import type { ComprobanteCfg, Venta } from '../types';
import { ANCHO, dibujar, type Hoja, type Lienzo } from './comprobantePdf';

/** Programa instalado en la PC de caja (carpeta impresion-directa). Solo atiende a esta misma computadora. */
const SERVICIO = 'http://127.0.0.1:9177';
const PUNTOS_MM = 8; // impresoras térmicas de 203 dpi
const BORDE_MM = 4; // el cabezal imprime 72 de los 80 mm
const PX_POR_PT = (25.4 / 72) * PUNTOS_MM;

/** Lo que `dibujar` usa de jsPDF, pero sobre un canvas: así el ticket directo sale igual que el PDF. */
function lienzo(c: CanvasRenderingContext2D): Lienzo {
  let pt = 10;
  let peso = 'normal';
  const px = (mm: number) => mm * PUNTOS_MM;
  const fuente = () => (c.font = `${peso} ${pt * PX_POR_PT}px Arial, Helvetica, sans-serif`);
  return {
    setFont: (_, estilo) => ((peso = estilo), fuente()),
    setFontSize: (n) => ((pt = n), fuente()),
    getFontSize: () => pt,
    text: (t, x, y, o) => {
      c.textAlign = o?.align || 'left';
      c.fillText(t, px(x), px(y));
    },
    setLineDashPattern: (p) => c.setLineDash(p.map(px)),
    line: (x1, y1, x2, y2) => {
      c.beginPath();
      c.moveTo(px(x1), Math.round(px(y1)));
      c.lineTo(px(x2), Math.round(px(y2)));
      c.stroke();
    },
    splitTextToSize: (t, ancho) => {
      const cabe = (s: string) => c.measureText(s).width <= px(ancho);
      const lineas: string[] = [];
      let actual = '';
      for (let palabra of t.split(' ')) {
        if (cabe(actual ? `${actual} ${palabra}` : palabra)) {
          actual = actual ? `${actual} ${palabra}` : palabra;
          continue;
        }
        if (actual) lineas.push(actual);
        while (!cabe(palabra)) {
          let n = palabra.length - 1;
          while (n > 1 && !cabe(palabra.slice(0, n))) n--;
          lineas.push(palabra.slice(0, n));
          palabra = palabra.slice(n);
        }
        actual = palabra;
      }
      return [...lineas, actual];
    },
  };
}

/** Ticket en blanco y negro puro, con el ancho exacto del cabezal. */
function ticketEnPuntos(hoja: Hoja, v: Venta, cfg: ComprobanteCfg, moneda: string, igv: number): HTMLCanvasElement {
  const preparar = (alto: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = (ANCHO - BORDE_MM * 2) * PUNTOS_MM;
    canvas.height = alto;
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    c.fillStyle = '#fff';
    c.fillRect(0, 0, canvas.width, alto);
    c.fillStyle = c.strokeStyle = '#000';
    c.lineWidth = 2;
    c.translate(-BORDE_MM * PUNTOS_MM, 0);
    return { canvas, c };
  };
  const alto = dibujar(hoja, lienzo(preparar(1).c), v, cfg, moneda, igv);
  const { canvas, c } = preparar(Math.ceil(alto * PUNTOS_MM));
  dibujar(hoja, lienzo(c), v, cfg, moneda, igv);
  const img = c.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < img.data.length; i += 4) img.data[i] = img.data[i + 1] = img.data[i + 2] = img.data[i] < 150 ? 0 : 255;
  c.putImageData(img, 0, 0);
  return canvas;
}

/** Órdenes para impresoras de tickets Epson (ESC/POS): imagen, avance y corte. */
function aEscPos(canvas: HTMLCanvasElement): Uint8Array {
  const { width, height } = canvas;
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height);
  const porFila = width / 8;
  const bytes: number[] = [0x1b, 0x40];
  for (let y0 = 0; y0 < height; y0 += 128) {
    const filas = Math.min(128, height - y0);
    bytes.push(0x1d, 0x76, 0x30, 0, porFila & 255, porFila >> 8, filas & 255, filas >> 8);
    for (let y = y0; y < y0 + filas; y++) {
      for (let b = 0; b < porFila; b++) {
        let byte = 0;
        for (let bit = 0; bit < 8; bit++) if (data[(y * width + b * 8 + bit) * 4] === 0) byte |= 128 >> bit;
        bytes.push(byte);
      }
    }
  }
  bytes.push(0x1d, 0x56, 66, 0);
  return new Uint8Array(bytes);
}

/**
 * Imprime sin preguntar en la impresora predeterminada de esta PC y devuelve su nombre.
 * Cada hoja sale cortada aparte. Devuelve null si el programa no está instalado; si falla al imprimir, lanza el error.
 */
export async function imprimirDirecto(v: Venta, cfg: ComprobanteCfg, moneda: string, igv: number, hojas: Hoja[] = ['boleta']): Promise<string | null> {
  let estado: { impresora: string; tickets: boolean };
  try {
    // La primera vez Chrome pregunta si la web puede usar este programa; por eso la espera es larga
    const r = await fetch(`${SERVICIO}/estado`, { signal: AbortSignal.timeout(30_000) });
    if (!r.ok) return null;
    estado = await r.json();
  } catch {
    return null;
  }
  if (!estado.impresora) throw new Error('Windows no tiene una impresora predeterminada');
  const dibujos = hojas.map((hoja) => ticketEnPuntos(hoja, v, cfg, moneda, igv));
  const enviar = async (ruta: string, cuerpo: Blob) => {
    const r = await fetch(`${SERVICIO}/imprimir/${ruta}`, { method: 'POST', body: cuerpo, signal: AbortSignal.timeout(30_000) });
    if (!r.ok) throw new Error((await r.text()) || 'La impresora no respondió');
  };
  // En la ticketera va todo en un solo envío, para que otra impresión no se meta en medio
  if (estado.tickets) await enviar('ticket', new Blob(dibujos.map((d) => aEscPos(d) as BlobPart)));
  else for (const d of dibujos) await enviar('imagen', await new Promise<Blob>((ok) => d.toBlob((b) => ok(b!), 'image/png')));
  return estado.impresora;
}
