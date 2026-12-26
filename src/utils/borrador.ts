import type { Pedido, VentaItem } from '../types';

/**
 * Pedido sin cobrar. Se guarda en la pestaña porque en el celular es fácil
 * cambiar de pantalla o que el navegador recargue la página a mitad de un pedido.
 */
export interface Borrador {
  items: VentaItem[];
  tipoComprobante: 'boleta' | 'factura';
  clienteDocumento: string;
  clienteNombre: string;
  metodoPago: string;
  montos: Record<string, string>;
  esDelivery: boolean;
  deliveryDireccion: string;
  deliveryContacto: string;
  costoDelivery: string;
  mesa: string;
  /** Pedido de un mozo que se está corrigiendo o que caja va a aceptar */
  pedido: { id: string; mozo: string } | null;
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
    deliveryContacto: d.deliveryContacto || '',
    costoDelivery: d.costoDelivery == null ? '' : String(d.costoDelivery),
    mesa: p.mesa || '',
    pedido: { id: p.id, mozo: p.mozo },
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
