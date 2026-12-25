import { useEffect, useRef } from 'react';
import { useGetMisPedidosQuery } from '../services/api';
import type { Pedido } from '../types';
import { useToast } from './Toast';

/** Le dice al mozo, esté en la pantalla que esté, si caja aceptó o devolvió un pedido suyo. */
export function AvisosMozo() {
  const { data: pedidos } = useGetMisPedidosQuery(undefined, { pollingInterval: 5000 });
  const antes = useRef<Map<string, Pedido> | null>(null);
  const toast = useToast();
  useEffect(() => {
    if (!pedidos) return;
    for (const p of antes.current ? pedidos : []) {
      const previo = antes.current!.get(p.id);
      const quien = p.mesa || 'Tu pedido';
      if (previo && previo.estado !== 'en_caja' && p.estado === 'en_caja') toast(`${quien}: pedido en caja`);
      else if (p.motivoDevolucion && previo?.motivoDevolucion !== p.motivoDevolucion) toast(`${quien}: caja lo devolvió. ${p.motivoDevolucion}`, 'err');
      else continue;
      navigator.vibrate?.(200);
    }
    antes.current = new Map(pedidos.map((p) => [p.id, p]));
  }, [pedidos, toast]);
  return null;
}
