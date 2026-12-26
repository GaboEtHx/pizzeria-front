import type { jsPDF as JsPDF } from 'jspdf';
import type { ComprobanteCfg, Venta, VentaItem } from '../types';
import { porciones } from './sabores';
import { esMovil } from './pantalla';
import { cobrosDe, desglosarIgv, fechaHora, horaLima, nombreMetodo, saldoDe } from './formato';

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

/** boleta: el comprobante del cliente. cocina: qué preparar y para quién, sin precios. */
export type Hoja = 'boleta' | 'cocina';

const esBebida = (it: VentaItem) => !!it.control?.startsWith('bebida') || /bebida|gaseosa/i.test(it.categoria || '');

/** Una venta de solo bebidas o anulada no tiene nada que preparar. Recién editada, cuenta solo lo que cambió. */
export const vaACocina = (v: Venta) =>
  !v.anuladaAt && (v.cambios ? [...v.cambios.agregados, ...v.cambios.quitados] : v.items).some((it) => !esBebida(it));

export function dibujar(hoja: Hoja, doc: Lienzo, v: Venta, cfg: ComprobanteCfg, moneda: string, igvActual: number): number {
  return hoja === 'cocina' ? dibujarCocina(doc, v) : dibujarBoleta(doc, v, cfg, moneda, igvActual);
}

function trazos(doc: Lienzo) {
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
  /** Cantidad a la izquierda y nombre grande, con las líneas siguientes alineadas al nombre. */
  const plato = (cantidad: number, nombre: string) => {
    const cant = `${cantidad} x`;
    const sangria = cantidad > 9 ? 19 : 14;
    doc.text(cant, MARGEN, y);
    for (const l of doc.splitTextToSize(limpio(nombre), DER - MARGEN - sangria)) {
      doc.text(l, MARGEN + sangria, y);
      y += alto();
    }
  };
  /** Un sabor de la pizza de arriba, alineado a su nombre. */
  const parte = (t: string) => {
    for (const l of doc.splitTextToSize(limpio(t), DER - MARGEN - 14)) {
      doc.text(l, MARGEN + 14, y);
      y += alto();
    }
  };
  const saltar = (mm: number) => (y += mm);
  return { fuente, centro, izquierda, fila, linea, plato, parte, saltar, fin: () => y };
}

/** Lo esencial en grande para leerlo de lejos. El número lo une con la boleta de caja. */
function dibujarCocina(doc: Lienzo, v: Venta): number {
  const { fuente, centro, izquierda, linea, plato, parte, saltar, fin } = trazos(doc);
  fuente(10, true);
  centro(v.cambios ? 'COCINA - CAMBIO EN EL PEDIDO' : 'COCINA');
  saltar(3);
  fuente(20, true);
  centro(v.numeroComprobante);
  fuente(10);
  centro(`${horaLima(v.cambios && v.editadaAt ? v.editadaAt : v.createdAt)} - ${v.origen === 'whatsapp' ? 'WhatsApp' : v.mozo ? `Mozo: ${v.mozo}` : `Caja: ${v.cajero || ''}`}`);
  linea();

  saltar(3);
  fuente(18, true);
  if (v.delivery) centro('DELIVERY');
  if (v.mesa) centro(v.mesa);
  if (!v.delivery && !v.mesa) centro('EN LOCAL');
  fuente(12, true);
  if (v.clienteNombre) centro(v.clienteNombre);
  if (v.delivery) {
    fuente(10.5);
    if (v.deliveryDireccion) centro(v.deliveryDireccion);
    if (v.deliveryContacto) centro(v.deliveryContacto);
  }
  linea();

  const listar = (items: VentaItem[], titulo = '') => {
    if (!items.length) return;
    if (titulo) {
      saltar(1);
      fuente(13, true);
      centro(titulo);
      saltar(3);
    }
    const platos = items.filter((i) => !esBebida(i));
    for (const it of platos) {
      fuente(18, true);
      plato(it.cantidad, it.producto.replace(/^pizza\s+/i, ''));
      fuente(15, true);
      for (const s of porciones(it.sabores)) parte(s);
      saltar(3);
    }
    const bebidas = items.filter(esBebida);
    if (!bebidas.length) return;
    if (platos.length) {
      saltar(-3);
      linea();
    }
    fuente(10);
    izquierda(`Bebidas: ${bebidas.map((b) => `${b.cantidad} ${b.producto}`).join(', ')}`);
    saltar(2);
  };
  saltar(3);
  if (v.cambios) {
    listar(v.cambios.agregados, '*** AGREGAR ***');
    if (v.cambios.agregados.length && v.cambios.quitados.length) {
      saltar(-2);
      linea();
    }
    listar(v.cambios.quitados, '*** YA NO PREPARAR ***');
  } else listar(v.items);
  return fin();
}

function dibujarBoleta(doc: Lienzo, v: Venta, cfg: ComprobanteCfg, moneda: string, igvActual: number): number {
  const { fuente, centro, izquierda, fila, linea, saltar, fin } = trazos(doc);
  const m = (n: number) => `${moneda} ${n.toFixed(2)}`;
  const simple = v.tipoComprobante === 'simple';

  fuente(12, true);
  centro(cfg.razonSocial);
  fuente(8.5);
  if (cfg.ruc && !simple) centro(`RUC ${cfg.ruc}`);
  if (cfg.direccion) centro(cfg.direccion);
  if (cfg.telefono) centro(`Tel. ${cfg.telefono}`);
  linea();

  fuente(10.5, true);
  centro({ boleta: 'BOLETA DE VENTA', factura: 'FACTURA', simple: 'PEDIDO' }[v.tipoComprobante]);
  centro(v.numeroComprobante);
  if (v.anuladaAt) centro('*** ANULADA ***');
  linea();

  fuente(8.5);
  izquierda(`Fecha: ${fechaHora(v.createdAt)}`);
  if (v.cajero) izquierda(`Cajero: ${v.cajero}`);
  if (v.mozo && !v.origen) izquierda(`Mozo: ${v.mozo}`);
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
    if (it.sabores?.length) izquierda(porciones(it.sabores).join(', '));
    fila(`${it.cantidad} x ${it.precio.toFixed(2)}`, (it.cantidad * it.precio).toFixed(2));
    saltar(0.6);
  }
  if (v.costoDelivery) {
    fuente(8.5, true);
    fila('Delivery', v.costoDelivery.toFixed(2));
  }
  linea();

  const tasa = v.igv ?? igvActual;
  const { base, igv } = desglosarIgv(v.total, tasa);
  fuente(8.5);
  if (!simple) {
    fila('Op. gravada', m(base));
    fila(`IGV (${tasa}%)`, m(igv));
  }
  fuente(12, true);
  saltar(1.2);
  fila('TOTAL', m(v.total));
  fuente(8.5);
  for (const p of cobrosDe(v)) fila(`Pagado con ${nombreMetodo(p.metodo).toLowerCase()}`, m(p.monto));
  const saldo = saldoDe(v);
  if (saldo > 0) {
    fuente(8.5, true);
    fila(v.montoPagado ? 'Falta pagar' : `Por pagar (${nombreMetodo(v.metodoPago).toLowerCase()})`, m(saldo));
    fuente(8.5);
  }
  linea();

  if (cfg.leyenda) centro(cfg.leyenda);
  if (simple) centro('Control interno, no es comprobante de pago');
  return fin();
}

/** Una página por hoja, cada una con el papel a su medida. */
async function crear(v: Venta, cfg: ComprobanteCfg, moneda: string, igv: number, hojas: Hoja[] = ['boleta']): Promise<JsPDF> {
  const { jsPDF } = await import('jspdf'); // se descarga solo al usarlo
  // Primera pasada para medir el alto; segunda con el papel a la medida
  const papel = (hoja: Hoja) => {
    const alto = dibujar(hoja, new jsPDF({ unit: 'mm', format: [ANCHO, 2000] }), v, cfg, moneda, igv);
    return [ANCHO, Math.max(alto + 4, ANCHO + 1)];
  };
  const doc = new jsPDF({ unit: 'mm', format: papel(hojas[0]) });
  doc.setProperties({ title: v.numeroComprobante });
  hojas.forEach((hoja, i) => {
    if (i) doc.addPage(papel(hoja));
    dibujar(hoja, doc, v, cfg, moneda, igv);
  });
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
export async function imprimirComprobante(v: Venta, cfg: ComprobanteCfg, moneda: string, igv: number, hojas?: Hoja[]): Promise<void> {
  const doc = await crear(v, cfg, moneda, igv, hojas);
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
