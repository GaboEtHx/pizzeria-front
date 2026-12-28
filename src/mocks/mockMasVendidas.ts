import type { PizzaPublica, Producto, Venta } from '../types';
import { agruparCarta } from '../utils/carta';

/** Versión corta de backend/src/catalogo/mas-vendidas.ts para los datos de demostración. */
export function masVendidas(productos: Producto[], ventas: Venta[]): PizzaPublica[] {
  const vendidas = (id: string) => ventas.flatMap((v) => v.items).filter((i) => i.productId === id).reduce((s, i) => s + i.cantidad, 0);
  return agruparCarta(productos.filter((p) => !p.sabores && /^pizza /i.test(p.nombre)))
    .map((g) => ({ nombre: g.nombre, tamanos: g.opciones.map((o) => ({ tamano: o.tamano, precio: o.producto.precio })), n: g.opciones.reduce((s, o) => s + vendidas(o.producto.id), 0) }))
    .filter((g) => g.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 5)
    .map(({ nombre, tamanos }) => ({ nombre, tamanos }));
}
