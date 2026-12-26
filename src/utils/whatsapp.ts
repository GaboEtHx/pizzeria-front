/** Celular peruano en 9 dígitos, o null. Acepta espacios, guiones y el +51. */
export function celularPeru(texto?: string | null): string | null {
  return (texto || '').replace(/[^\d]/g, '').match(/^(?:0?0?51)?(9\d{8})$/)?.[1] ?? null;
}

/** Lo que se le escribe al cliente cuando sale su pedido. El bot usa el mismo texto (backend: src/common/whatsapp.ts). */
export function textoSalida(v: { tipoComprobante: string; clienteNombre?: string | null; deliveryDireccion?: string | null; total: number }): string {
  // En facturas el nombre es la razón social; de la RENIEC llega todo en mayúsculas
  const n = v.tipoComprobante === 'boleta' ? (v.clienteNombre || '').trim().split(/\s+/)[0] : '';
  const nombre = n ? ` ${n[0].toUpperCase()}${n.slice(1).toLowerCase()}` : '';
  return `Hola${nombre} 👋 Tu pedido de Pizzería Gabriel ya salió del local${v.deliveryDireccion ? ` y va en camino a ${v.deliveryDireccion}` : ''}. 🍕🛵\nTotal: S/ ${v.total.toFixed(2)}\n¡Gracias por tu preferencia!`;
}

/** Abre el chat con el cliente con el texto ya escrito; solo falta pulsar enviar. */
export const enlaceWhatsapp = (celular: string, texto: string) => `https://wa.me/51${celular}?text=${encodeURIComponent(texto)}`;
