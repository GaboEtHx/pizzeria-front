import { useEffect, useRef, useState } from 'react';

export const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Lleva una copia de `desde` hasta el pedido que esté a la vista ([data-destino="pedido"]). */
export function volarAlPedido(desde: Element | null | undefined) {
  if (!desde || quieto()) return;
  const destino = [...document.querySelectorAll('[data-destino="pedido"]')].find((d) => d.getClientRects().length);
  const a = desde.getBoundingClientRect();
  // En celular la barra del pedido aparece con el primer producto: se apunta a donde va a salir
  const b = destino?.getBoundingClientRect() ?? new DOMRect(24, window.innerHeight - 120, 40, 40);
  const copia = desde.cloneNode(true) as HTMLElement;
  Object.assign(copia.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: '0', zIndex: '80', pointerEvents: 'none' });
  copia.setAttribute('aria-hidden', 'true');
  document.body.appendChild(copia);
  const dx = b.left + b.width / 2 - a.left - a.width / 2;
  const dy = b.top + b.height / 2 - a.top - a.height / 2;
  const vuelo = copia.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) scale(1.25) rotate(120deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.35) rotate(300deg)`, opacity: 0.5 },
    ],
    { duration: 480, easing: 'cubic-bezier(.4, 0, .5, 1)' },
  );
  vuelo.onfinish = vuelo.oncancel = () => copia.remove();
}

/** El número avanza hasta su valor nuevo en vez de cambiar de golpe. */
export function useConteo(n: number, ms = 300) {
  const [visto, setVisto] = useState(n);
  const actual = useRef(n);
  useEffect(() => {
    const desde = actual.current;
    if (desde === n) return;
    if (quieto() || document.hidden) {
      actual.current = n;
      setVisto(n);
      return;
    }
    let cuadro = 0;
    const inicio = performance.now();
    const paso = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - inicio) / ms));
      actual.current = k === 1 ? n : desde + (n - desde) * (1 - (1 - k) ** 3);
      setVisto(actual.current);
      if (k < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [n, ms]);
  return visto;
}
