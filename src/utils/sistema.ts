import { useLayoutEffect } from 'react';

/** Activa los colores del sistema de ventas (src/index.css) mientras se está en el login o el panel. */
export function useModoSistema() {
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.add('sistema');
    // Barra del navegador del celular del mismo color que la cabecera
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const antes = meta?.content;
    const pintar = () => {
      if (meta) meta.content = html.classList.contains('dark') ? '#101d3e' : '#0052d9';
    };
    pintar();
    const soltar = window.pzTema?.suscribir(pintar);
    return () => {
      soltar?.();
      html.classList.remove('sistema');
      if (meta) meta.content = html.classList.contains('dark') ? '#172033' : antes === '#172033' || !antes ? '#ffffff' : antes;
    };
  }, []);
}
