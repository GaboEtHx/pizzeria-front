import type { Pedido, TipoComprobante, Venta, VentaItem } from '../types';

/**
 * Pedido sin cobrar. Se guarda en la pestaña porque en el celular es fácil
 * cambiar de pantalla o que el navegador recargue la página a mitad de un pedido.
 */
export interface Borrador {
  items: VentaItem[];
  tipoComprobante: TipoComprobante;
  clienteDocumento: string;
  clienteNombre: string;
  metodoPago: string;
  montos: Record<string, string>;
  esDelivery: boolean;
  deliveryDireccion: string;
  deliveryReferencia?: string;
  deliveryContacto: string;
  costoDelivery: string;
  mesa: string;
  /** Pedido de un mozo que se está corrigiendo o que caja va a aceptar */
  pedido: { id: string; mozo: string } | null;
  /** Venta ya registrada que se está cambiando */
  venta?: { id: string; numero: string } | null;
}

/** Avisa a la pantalla de venta, si está abierta, que lea el borrador otra vez. */
export const EVENTO_CARGA = 'pz-cargar-pedido';

const clave = (usuario?: string | null) => `pz_pedido_${usuario || ''}`;

export function leerBorrador(usuario?: string | null): Partial<Borrador> {
  try {
    return JSON.parse(sessionStorage.getItem(clave(usuario)) || '{}') || {};
  } catch {
    return {};
  }
}

export function guardarBorrador(usuario: string | null | undefined, b: Borrador) {
  try {
    sessionStorage.setItem(clave(usuario), JSON.stringify(b));
  } catch {
    /* sin almacenamiento: el pedido vive solo en memoria */
  }
}

/** Pone un pedido guardado en la pantalla de venta. */
export function cargarEnVenta(usuario: string | null | undefined, p: Pedido, d: Pedido['datos']) {
  guardarBorrador(usuario, {
    items: p.items,
    tipoComprobante: d.tipoComprobante,
    clienteDocumento: d.clienteDocumento || '',
    clienteNombre: d.clienteNombre || '',
    metodoPago: d.metodoPago,
    montos: Object.fromEntries((d.pagos || []).map((x) => [x.metodo, String(x.monto)])),
    esDelivery: !!d.delivery,
    deliveryDireccion: d.deliveryDireccion || '',
    deliveryReferencia: d.deliveryReferencia || '',
    deliveryContacto: d.deliveryContacto || '',
    costoDelivery: d.costoDelivery == null ? '' : String(d.costoDelivery),
    mesa: p.mesa || '',
    pedido: { id: p.id, mozo: p.mozo },
  });
  window.dispatchEvent(new Event(EVENTO_CARGA));
}

/** Pone una venta ya registrada en la pantalla de venta, para agregar o quitar cosas. */
export function editarEnVenta(usuario: string | null | undefined, v: Venta) {
  guardarBorrador(usuario, {
    items: v.items,
    tipoComprobante: v.tipoComprobante,
    clienteDocumento: v.clienteDocumento || '',
    clienteNombre: v.clienteNombre || '',
    metodoPago: 'efectivo', // el pago se confirma aparte, en Ventas
    montos: {},
    esDelivery: v.delivery,
    deliveryDireccion: v.deliveryDireccion || '',
    deliveryReferencia: v.deliveryReferencia || '',
    deliveryContacto: v.deliveryContacto || '',
    costoDelivery: v.costoDelivery == null ? '' : String(v.costoDelivery),
    mesa: v.mesa || '',
    pedido: null,
    venta: { id: v.id, numero: v.numeroComprobante },
  });
  window.dispatchEvent(new Event(EVENTO_CARGA));
}

export function borrarBorrador(usuario?: string | null) {
  try {
    sessionStorage.removeItem(clave(usuario));
  } catch {
    /* nada que borrar */
  }
}
