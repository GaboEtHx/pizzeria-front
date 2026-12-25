import type { FilaStock, StockDia } from '../types';
import { fechaLima } from '../utils/formato';
import type { MockDbShape } from './mockDb';

// Copia simplificada de backend/src/jornadas/stock.service.ts y catalogo/control-stock.ts
const MASAS = [
  { clave: 'personal', nombre: 'Personal' },
  { clave: 'pequena', nombre: 'Pequeña' },
  { clave: 'mediana', nombre: 'Mediana' },
  { clave: 'grande', nombre: 'Grande' },
  { clave: 'extra_grande', nombre: 'Extra grande' },
];
const esBebida = (c?: string | null) => c === 'bebida' || c === 'bebida_promo';

export function deducirControl(nombre: string, categoria = ''): string | null {
  const n = nombre.trim().toLowerCase();
  if (/extra\s*grande/i.test(categoria)) return 'extra_grande';
  if (/bebida|gaseosa/i.test(categoria)) return /pepsi.*(litro y medio|1[.,]5)/.test(n) ? 'bebida_promo' : 'bebida';
  if (!/^pizza/i.test(categoria) && !n.startsWith('pizza ')) return null;
  return MASAS.find((x) => n.endsWith(' ' + x.nombre.toLowerCase()))?.clave ?? null;
}

export function stockDia(db: MockDbShape, fecha: string): StockDia {
  const j = db.jornadas[fecha];
  if (j?.estado === 'finalizada' && j.datos?.stock) return j.datos.stock;
  const bebidas = db.productos.filter((p) => esBebida(p.control));
  const promoId = bebidas.find((p) => p.control === 'bebida_promo')?.id;
  const filas: { clave: string; nombre: string; esPromo?: boolean }[] = [
    ...MASAS,
    ...bebidas.map((p) => ({ clave: p.id, nombre: p.nombre, ...(p.id === promoId && { esPromo: true }) })),
  ];
  const dias = [...Object.keys(db.ingresos), ...db.gastos.filter((g) => g.productoId).map((g) => g.fecha), fecha].filter((f) => f <= fecha).sort();

  let sobra: Record<string, number> = {};
  for (let f = dias[0]; ; f = new Date(Date.parse(f) + 86_400_000).toISOString().slice(0, 10)) {
    const items = db.ventas.filter((v) => !v.anuladaAt && fechaLima(v.createdAt) === f).flatMap((v) => v.items);
    const contar = (ok: (control: string | null | undefined, id: string) => boolean) =>
      items.reduce((s, i) => (ok(i.control, i.productId) ? s + i.cantidad : s), 0);
    const hoy: FilaStock[] = filas.map((x) => {
      const r = {
        ...x,
        ayer: sobra[x.clave] || 0,
        ingreso: db.ingresos[f]?.[x.clave] || 0,
        comprado: db.gastos.reduce((s, g) => (g.fecha === f && g.productoId === x.clave ? s + (g.unidades || 0) : s), 0),
        vendido: contar((c, id) => (esBebida(c) ? id : c) === x.clave),
        promo: x.esPromo ? contar((c) => c === 'extra_grande') : 0,
      };
      return { ...r, queda: r.ayer + r.ingreso + r.comprado - r.vendido - r.promo };
    });
    const cerrado = f < fecha && db.jornadas[f]?.estado === 'finalizada' ? db.jornadas[f].datos?.stock : undefined;
    if (f >= fecha) return { masas: hoy.slice(0, MASAS.length), gaseosas: hoy.slice(MASAS.length) };
    sobra = Object.fromEntries((cerrado ? [...cerrado.masas, ...cerrado.gaseosas] : hoy).map((x) => [x.clave, Math.max(0, x.queda)]));
  }
}
