import type { Venta } from '../types';

const TZ = 'America/Lima';

/** Día en Perú (YYYY-MM-DD). No usar toISOString(): da la fecha en UTC. */
export function fechaLima(d: Date | string = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d));
}

export function horaLima(d: Date | string = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(d));
}

/** 24/12/2026 20:15 */
export function fechaHora(d: Date | string): string {
  return `${fechaCorta(fechaLima(d))} ${horaLima(d)}`;
}

/** YYYY-MM-DD → DD/MM/YYYY */
export function fechaCorta(fecha: string): string {
  return fecha.split('-').reverse().join('/');
}

export const redondear = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export const METODOS: Record<string, string> = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
  yape: 'Yape',
  plin: 'Plin',
  mixto: 'Mixto',
};
export const nombreMetodo = (m: string) => METODOS[m] || m;

/** Pagos de una venta por método (los mixtos vienen desglosados). */
export function pagosDe(v: Venta): { metodo: string; monto: number }[] {
  return v.pagos?.length ? v.pagos : [{ metodo: v.metodoPago, monto: v.total }];
}

/** Lo que falta cobrar. Las ventas de antes de este control cuentan como pagadas. */
export const saldoDe = (v: Venta) => redondear(v.total - (v.montoPagado ?? v.total));

/** Lo ya cobrado, por método. */
export function cobrosDe(v: Venta): { metodo: string; monto: number }[] {
  if (v.cobros?.length) return v.cobros;
  return saldoDe(v) <= 0 ? pagosDe(v) : [];
}

const DOCUMENTO = { boleta: 'Boleta de venta', factura: 'Factura', simple: 'Pedido simple' };
export const nombreComprobante = (tipo: keyof typeof DOCUMENTO) => DOCUMENTO[tipo];

/** Los precios de la carta ya incluyen IGV: aquí se separa. */
export function desglosarIgv(total: number, tasa: number) {
  const base = redondear(total / (1 + tasa / 100));
  return { base, igv: redondear(total - base) };
}

/** Mensaje legible de un error del API (Nest usa `message`; el mock, `detail`). */
export function mensajeError(e: any): string {
  const m = e?.data?.message ?? e?.data?.detail ?? e?.message;
  if (Array.isArray(m)) return m.join('. ');
  if (m) return String(m);
  return e?.status === 'FETCH_ERROR' ? 'No hay conexión con el servidor' : 'Ocurrió un error inesperado';
}
