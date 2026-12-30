import { memo } from 'react';
import { Pizza, ingredientesDe, llenar } from './landing/Pizza';
import { Arte, type Tipo } from './landing/ingredientes';

/** La tajada con los ingredientes del sabor. Lo que no es pizza lleva el ícono de su categoría. */
export const Dibujo = memo(function Dibujo({ nombre, categoria = '', icono, className = 'w-11 h-11' }: { nombre: string; categoria?: string; icono?: string; className?: string }) {
  const esPizza = /pizza|extra\s*grande/i.test(`${categoria} ${nombre}`);
  return (
    <span data-dibujo aria-hidden="true" className={`shrink-0 inline-flex items-center justify-center ${className}`}>
      {esPizza ? <Pizza soloTajada puestos={llenar(ingredientesDe(nombre), 3)} className="w-full h-full" /> : <span className="text-[1.75rem] leading-none">{icono || '🍽️'}</span>}
    </span>
  );
});

const VUELAN: Tipo[] = ['pepperoni', 'albahaca', 'champinon', 'aceituna', 'tomate', 'pina', 'pepperoni', 'pimiento', 'albahaca', 'jamon'];

/** Ingredientes que saltan una sola vez, al terminar algo importante. */
export function Estallido() {
  return (
    <span aria-hidden="true" className="absolute left-1/2 top-1/2 pointer-events-none">
      {VUELAN.map((t, i) => {
        const g = (i / VUELAN.length) * Math.PI * 2 - 1.4;
        return (
          <svg key={i} viewBox="0 0 100 100" className="estalla absolute w-7 h-7 -ml-3.5 -mt-3.5" style={{ '--dx': `${Math.cos(g) * (110 + (i % 3) * 34)}px`, '--dy': `${Math.sin(g) * (58 + (i % 2) * 22)}px` } as React.CSSProperties}>
            <Arte tipo={t} />
          </svg>
        );
      })}
    </span>
  );
}
