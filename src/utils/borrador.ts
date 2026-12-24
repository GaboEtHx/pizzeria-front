import type { VentaItem } from '../types';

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
}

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

export function borrarBorrador(usuario?: string | null) {
  try {
    sessionStorage.removeItem(clave(usuario));
  } catch {
    /* nada que borrar */
  }
}
