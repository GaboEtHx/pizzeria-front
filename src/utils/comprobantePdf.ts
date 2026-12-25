import type { jsPDF as JsPDF } from 'jspdf';
import type { ComprobanteCfg, Venta } from '../types';
import { esMovil } from './pantalla';
import { desglosarIgv, fechaHora, nombreMetodo, pagosDe } from './formato';

export const ANCHO = 80; // papel térmico de 80 mm
const MARGEN = 5;
const DER = ANCHO - MARGEN;

// Las fuentes incluidas en jsPDF solo cubren Latin-1 (tildes y ñ sí, emojis no)
const limpio = (t: unknown) => String(t ?? '').replace(/[^\x20-\x7E\xA0-\xFF]/g, '').trim();

/** Lo que hace falta para dibujar el ticket. Lo cumplen jsPDF y el canvas de impresionDirecta.ts */
export interface Lienzo {
  setFont(nombre: string, estilo: string): unknown;
  setFontSize(pt: number): unknown;
  getFontSize(): number;
  text(t: string, x: number, y: number, o?: { align: 'center' | 'right' }): unknown;
  splitTextToSize(t: string, ancho: number): string[];
  setLineDashPattern(patron: number[], fase: number): unknown;
  line(x1: number, y1: number, x2: number, y2: number): unknown;
}

export function dibujar(doc: Lienzo, v: Venta, cfg: ComprobanteCfg, moneda: string, igvActual: number): number {
  let y = 7;
  const fuente = (tam: number, negrita = false) => {
    doc.setFont('helvetica', negrita ? 'bold' : 'normal');
    doc.setFontSize(tam);
  };
  const alto = () => doc.getFontSize() * 0.42;
  const centro = (t: unknown) => {
    for (const l of doc.splitTextToSize(limpio(t), ANCHO - MARGEN * 2)) {
      doc.text(l, ANCHO / 2, y, { align: 'center' });
      y += alto();
    }
  };
  const izquierda = (t: unknown) => {
    for (const l of doc.splitTextToSize(limpio(t), ANCHO - MARGEN * 2)) {
      doc.text(l, MARGEN, y);
      y += alto();
    }
  };
  const fila = (a: string, b: string) => {
    doc.text(a, MARGEN, y);
    doc.text(b, DER, y, { align: 'right' });
    y += alto() + 0.4;
  };
  const linea = () => {
    y += 0.4;
    doc.setLineDashPattern([1, 1], 0);
    doc.line(MARGEN, y, DER, y);
    y += 4;
  };
  const m = (n: number) => `${moneda} ${n.toFixed(2)}`;

  fuente(12, true);
  centro(cfg.razonSocial);
  fuente(8.5);
  if (cfg.ruc) centro(`RUC ${cfg.ruc}`);
  if (cfg.direccion) centro(cfg.direccion);
  if (cfg.telefono) centro(`Tel. ${cfg.telefono}`);
  linea();

  fuente(10.5, true);
  centro(v.tipoComprobante === 'factura' ? 'FACTURA' : 'BOLETA DE VENTA');
  centro(v.numeroComprobante);
  if (v.anuladaAt) centro('*** ANULADA ***');
  linea();

  fuente(8.5);
  izquierda(`Fecha: ${fechaHora(v.createdAt)}`);
  if (v.cajero) izquierda(`Cajero: ${v.cajero}`);
  if (v.mozo) izquierda(`Mozo: ${v.mozo}`);
  if (v.clienteNombre) izquierda(`Cliente: ${v.clienteNombre}`);
  if (v.clienteDocumento) izquierda(`${v.tipoComprobante === 'factura' ? 'RUC' : 'DNI'}: ${v.clienteDocumento}`);
  if (v.delivery) {
    izquierda(`Delivery: ${v.deliveryDireccion || '-'}`);
    if (v.deliveryContacto) izquierda(`Contacto: ${v.deliveryContacto}`);
  }
  linea();

  for (const it of v.items) {
    fuente(8.5, true);
    izquierda(it.producto);
    fuente(8.5);
    fila(`${it.cantidad} x ${it.precio.toFixed(2)}`, (it.cantidad * it.precio).toFixed(2));
    y += 0.6;
  }
  linea();

  const tasa = v.igv ?? igvActual;
  const { base, igv } = desglosarIgv(v.total, tasa);
  fuente(8.5);
  fila('Op. gravada', m(base));
  fila(`IGV (${tasa}%)`, m(igv));
  fuente(12, true);
  y += 1.2;
  fila('TOTAL', m(v.total));
  fuente(8.5);
  for (const p of pagosDe(v)) fila(`Pago ${nombreMetodo(p.metodo).toLowerCase()}`, m(p.monto));
  linea();

  if (cfg.leyenda) centro(cfg.leyenda);
  if (v.sunatEstado === 'PENDIENTE') {
    y += 1.5;
    fuente(7);
    centro('Documento interno. Comprobante pendiente de envío a SUNAT.');
  }
  return y;
}

async function crear(v: Venta, cfg: ComprobanteCfg, moneda: string, igv: number): Promise<JsPDF> {
  const { jsPDF } = await import('jspdf'); // se descarga solo al usarlo
  // Primera pasada para medir el alto; segunda con el papel a la medida
  const alto = dibujar(new jsPDF({ unit: 'mm', format: [ANCHO, 2000] }), v, cfg, moneda, igv);
  const doc = new jsPDF({ unit: 'mm', format: [ANCHO, Math.max(alto + 4, ANCHO + 1)] });
  doc.setProperties({ title: v.numeroComprobante });
  dibujar(doc, v, cfg, moneda, igv);
  return doc;
}

export async function descargarComprobante(v: Venta, cfg: ComprobanteCfg, moneda: string, igv: number) {
  (await crear(v, cfg, moneda, igv)).save(`${v.numeroComprobante}.pdf`);
}

/** Descarga el generador de PDF por adelantado para que el menú de compartir responda al primer toque. */
export const prepararPdf = () => void import('jspdf').catch(() => {});

/**
 * Menú de compartir del teléfono: WhatsApp, impresora, correo, etc.
 * Los navegadores móviles no imprimen un PDF incrustado, así que esto reemplaza a "Imprimir".
 */
async function compartir(doc: JsPDF, nombre: string) {
  const archivo = new File([doc.output('blob')], nombre, { type: 'application/pdf' });
  if (!navigator.canShare?.({ files: [archivo] })) return void doc.save(nombre);
  try {
    await navigator.share({ files: [archivo], title: nombre });
  } catch (e: any) {
    if (e?.name !== 'AbortError') doc.save(nombre); // AbortError: la persona cerró el menú
  }
}

/** En PC abre la ventana de impresión del navegador, donde se elige la impresora; en celular y tablet, el menú de compartir. */
export async function imprimirComprobante(v: Venta, cfg: ComprobanteCfg, moneda: string, igv: number) {
  const doc = await crear(v, cfg, moneda, igv);
  if (esMovil()) return compartir(doc, `${v.numeroComprobante}.pdf`);
  const url = URL.createObjectURL(doc.output('blob'));
  document.getElementById('pz-impresion')?.remove();
  const marco = document.createElement('iframe');
  marco.id = 'pz-impresion';
  marco.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
  marco.onload = () => {
    try {
      marco.contentWindow!.focus();
      marco.contentWindow!.print();
    } catch {
      window.open(url, '_blank');
    }
  };
  marco.src = url;
  document.body.appendChild(marco);
  setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
}
