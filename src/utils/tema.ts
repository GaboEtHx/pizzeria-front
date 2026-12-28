import { useSyncExternalStore } from 'react';

/** Lo define public/tema.js, que se carga antes que la app. */
declare global {
  interface Window {
    pzTema?: { esOscuro(): boolean; alternar(x?: number, y?: number): void; suscribir(f: () => void): () => void };
  }
}

const suscribir = (f: () => void) => window.pzTema?.suscribir(f) ?? (() => {});
const esOscuro = () => window.pzTema?.esOscuro() ?? false;

export const useOscuro = () => useSyncExternalStore(suscribir, esOscuro);
/** El cambio se abre desde el centro de `boton`. */
export const alternarTema = (boton: Element) => {
  const r = boton.getBoundingClientRect();
  window.pzTema?.alternar(r.left + r.width / 2, r.top + r.height / 2);
};
