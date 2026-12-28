import type { Producto, SaboresAElegir, VentaItem } from '../types';
import { redondear } from './formato';

/** Se cobra el recargo más alto de los elegidos, no la suma. El servidor hace la misma cuenta (backend: src/catalogo/sabores.ts). */
export const precioCon = (p: Pick<Producto, 'precio' | 'sabores'>, sabores: string[] = []) =>
  redondear(p.precio + Math.max(0, ...(p.sabores?.opciones || []).filter((o) => sabores.includes(o.nombre)).map((o) => o.recargo)));

export const cabenSabores = (n: number, { cantidad, minimo }: SaboresAElegir) => n >= (minimo ?? cantidad) && n <= cantidad;

/** "2 sabores" o "de 2 a 4 sabores". Con varios tamaños, abarca a todos. */
export function cuantosSabores(...configs: SaboresAElegir[]) {
  const desde = Math.min(...configs.map((c) => c.minimo ?? c.cantidad));
  const hasta = Math.max(...configs.map((c) => c.cantidad));
  return desde < hasta ? `de ${desde} a ${hasta} sabores` : `${hasta} sabores`;
}

/** Mismo producto con los mismos sabores, sin importar el orden. */
export const claveItem = (i: Pick<VentaItem, 'productId' | 'sabores'>) => [i.productId, ...[...(i.sabores || [])].sort()].join('|');

/** Lo único que se manda al servidor de cada línea. */
export const paraEnviar = (items: VentaItem[]) => items.map(({ productId, cantidad, sabores }) => ({ productId, cantidad, ...(sabores?.length && { sabores }) }));

/** ["Americana", "Americana", "Queen", "Pollo"] → ["½ Americana", "¼ Queen", "¼ Pollo"] */
export function porciones(sabores: string[] = []): string[] {
  const partes = new Map<string, number>();
  for (const s of sabores) partes.set(s, (partes.get(s) || 0) + 1);
  const signo: Record<string, string> = { '1/2': '½', '2/4': '½', '1/4': '¼', '3/4': '¾' };
  const n = sabores.length;
  return [...partes].map(([s, k]) => (k === n ? `Toda de ${s}` : `${signo[`${k}/${n}`] || `${k}/${n}`} ${s}`));
}

/** "Bolognesa +2" por línea ↔ lista de sabores con su recargo. */
export function leerOpciones(texto: string): SaboresAElegir['opciones'] {
  const vistas = new Map<string, { nombre: string; recargo: number }>();
  for (const linea of texto.split('\n')) {
    const [, nombre, recargo] = linea.trim().match(/^(.*?)(?:\s*\+\s*(\d+(?:[.,]\d{1,2})?))?$/) || [];
    if (nombre) vistas.set(nombre.toLowerCase(), { nombre: nombre.slice(0, 60), recargo: Number((recargo || '0').replace(',', '.')) });
  }
  return [...vistas.values()];
}
export const escribirOpciones = (o: SaboresAElegir['opciones']) => o.map((x) => (x.recargo ? `${x.nombre} +${x.recargo}` : x.nombre)).join('\n');
