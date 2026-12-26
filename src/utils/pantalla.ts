import { useEffect, useState } from 'react';

function useMedia(consulta: string) {
  const [coincide, setCoincide] = useState(() => window.matchMedia(consulta).matches);
  useEffect(() => {
    const m = window.matchMedia(consulta);
    const cambio = () => setCoincide(m.matches);
    cambio();
    m.addEventListener('change', cambio);
    return () => m.removeEventListener('change', cambio);
  }, [consulta]);
  return coincide;
}

/** Hay ancho para tablas; si no, las listas se muestran como tarjetas. */
export const useCabeTabla = () => useMedia('(min-width: 768px)');

/** Para tablas con muchos botones, como Ventas. */
export const useCabeTablaAncha = () => useMedia('(min-width: 1024px)');

/** Mismo criterio que `tablet:` en tailwind.config.js */
export const useDosColumnas = () => useMedia('(min-width: 768px) and (min-height: 500px)');

/** Evita que la página de fondo se desplace con una ventana abierta. */
export function useBloquearScroll(activo: boolean) {
  useEffect(() => {
    if (!activo) return;
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previo;
    };
  }, [activo]);
}

/** Celular o tablet (los iPad se identifican como Mac, pero tienen pantalla táctil). */
export const esMovil = () =>
  /Android|iPhone|iPad/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
