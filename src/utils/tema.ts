import { useSyncExternalStore } from 'react';

/** Lo define public/tema.js, que se carga antes que la app. */
declare global {
  interface Window {
    pzTema?: { esOscuro(): boolean; alternar(): void; suscribir(f: () => void): () => void };
  }
}

const suscribir = (f: () => void) => window.pzTema?.suscribir(f) ?? (() => {});
const esOscuro = () => window.pzTema?.esOscuro() ?? false;

export const useOscuro = () => useSyncExternalStore(suscribir, esOscuro);
export const alternarTema = () => window.pzTema?.alternar();
