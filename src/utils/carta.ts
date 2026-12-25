import type { Producto } from '../types';

const TAMANOS = ['Personal', 'Pequeña', 'Mediana', 'Grande', 'Gordita', 'Litro', 'Litro y Medio'];

export interface GrupoCarta {
  clave: string;
  nombre: string;
  categoryId: string;
  /** Una entrada por tamaño. Sin tamaño (tamano = '') si el producto es único. */
  opciones: { tamano: string; producto: Producto }[];
}

/** Junta "Pizza Americana Personal/Pequeña/Mediana/Grande" en una sola tarjeta. */
export function agruparCarta(productos: Producto[]): GrupoCarta[] {
  const grupos = new Map<string, GrupoCarta>();
  for (const p of productos) {
    const nombre = p.nombre.trim();
    const tamano = TAMANOS.find((t) => nombre.toLowerCase().endsWith(' ' + t.toLowerCase())) || '';
    const base = tamano ? nombre.slice(0, -tamano.length).trim() : nombre;
    // Dos productos con el mismo nombre y tamaño no se mezclan: cada uno conserva su botón
    let clave = `${p.categoryId}|${base.toLowerCase()}`;
    if (!tamano || grupos.get(clave)?.opciones.some((o) => o.tamano === tamano)) clave += `|${p.id}`;
    const g = grupos.get(clave) || { clave, nombre: base.replace(/^pizza\s+/i, ''), categoryId: p.categoryId, opciones: [] };
    g.opciones.push({ tamano, producto: p });
    grupos.set(clave, g);
  }
  const lista = [...grupos.values()];
  for (const g of lista) g.opciones.sort((a, b) => TAMANOS.indexOf(a.tamano) - TAMANOS.indexOf(b.tamano));
  return lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

/** Hasta 4 tamaños en una fila; con más (gaseosas), de 3 en 3. */
export const columnas = (g: GrupoCarta) => (g.opciones.length > 4 ? 'grid-cols-3' : 'grid-cols-4');

/** Para buscar sin importar tildes ni mayúsculas. */
export const normalizar = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
