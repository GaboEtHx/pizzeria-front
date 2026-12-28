import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { Ingrediente, nombreDe, type Tipo } from './ingredientes';
import { sinMovimiento } from './datos';

/**
 * Mueve los hijos con `data-prof` según el scroll y el mouse. Más profundidad = se mueve más.
 * Usa la propiedad `translate` para no pisar los `transform` propios de cada elemento.
 */
export function Escena({ children, className = '', ...p }: { children: ReactNode; className?: string; id?: string; 'aria-labelledby'?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || sinMovimiento()) return;
    const capas = [...el.querySelectorAll<HTMLElement>('[data-prof]')].map((n) => ({ n, f: Number(n.dataset.prof) }));
    const mouse = { x: 0, y: 0, hx: 0, hy: 0 };
    let cuadro = 0;
    let visible = false;
    const pintar = () => {
      cuadro = 0;
      mouse.x += (mouse.hx - mouse.x) * 0.12;
      mouse.y += (mouse.hy - mouse.y) * 0.12;
      const r = el.getBoundingClientRect();
      // La primera sección parte de su sitio; las demás se acomodan al quedar centradas
      const lejos = el.dataset.inicio !== undefined ? r.top - 68 : r.top + r.height / 2 - innerHeight / 2;
      for (const { n, f } of capas) n.style.translate = `${(mouse.x * f * 46).toFixed(1)}px ${(lejos * f + mouse.y * f * 46).toFixed(1)}px`;
      if (Math.abs(mouse.hx - mouse.x) + Math.abs(mouse.hy - mouse.y) > 0.004) pedir();
    };
    const pedir = () => {
      if (visible && !cuadro) cuadro = requestAnimationFrame(pintar);
    };
    const alMover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mouse.hx = 0.5 - e.clientX / innerWidth;
      mouse.hy = 0.5 - e.clientY / innerHeight;
      pedir();
    };
    const ojo = new IntersectionObserver(([e]) => { visible = e.isIntersecting; pedir(); }, { rootMargin: '120px' });
    ojo.observe(el);
    addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir);
    addEventListener('pointermove', alMover, { passive: true });
    return () => {
      ojo.disconnect();
      cancelAnimationFrame(cuadro);
      removeEventListener('scroll', pedir);
      removeEventListener('resize', pedir);
      removeEventListener('pointermove', alMover);
    };
  }, []);
  return (
    <section ref={ref} className={`relative overflow-hidden ${className}`} {...p} {...(p.id === 'top' && { 'data-inicio': '' })}>
      {children}
    </section>
  );
}

export interface Suelto {
  tipo: Tipo;
  /** Posición en % de la sección */
  x: number;
  y: number;
  /** Ancho en rem */
  t: number;
  prof: number;
  giro?: number;
  /** Solo en pantallas grandes, para no tapar el texto en el celular */
  grande?: boolean;
  /** Solo en celular y tablet */
  chica?: boolean;
}

/** Ingredientes sueltos alrededor del contenido. Con `alTocar` son botones; sin él, adorno. */
export function Sueltos({ lista, alTocar }: { lista: Suelto[]; alTocar?: (t: Tipo, desde: HTMLElement) => void }) {
  return (
    <>
      {lista.map((s, i) => {
        const estilo: CSSProperties = { left: `${s.x}%`, top: `${s.y}%`, width: `clamp(${s.t * 0.62}rem, ${s.t * 1.15}vw, ${s.t}rem)` };
        const clase = `absolute ${s.grande ? 'hidden lg:block' : s.chica ? 'lg:hidden' : ''}`;
        const dibujo = (
          <span className="block" style={{ rotate: `${s.giro ?? 0}deg` }}>
            <Ingrediente tipo={s.tipo} className="w-full block" />
          </span>
        );
        return alTocar ? (
          <button key={i} type="button" data-prof={s.prof} style={estilo} aria-label={`Poner ${nombreDe(s.tipo).toLowerCase()} en la pizza`} onClick={(e) => alTocar(s.tipo, e.currentTarget)} className={`pz-suelto z-10 rounded-full ${clase}`}>
            {dibujo}
          </button>
        ) : (
          <span key={i} data-prof={s.prof} aria-hidden="true" style={estilo} className={`pointer-events-none ${clase}`}>
            {dibujo}
          </span>
        );
      })}
    </>
  );
}
