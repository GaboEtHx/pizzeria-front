import { useState } from 'react';
import { TAMANOS, vibrar } from './datos';
import { Escena, Sueltos, type Suelto } from './Parallax';
import { Pizza, llenar } from './Pizza';

const SUELTOS: Suelto[] = [
  { tipo: 'pepperoni', x: 92, y: 10, t: 5.5, prof: 0.24, grande: true },
  { tipo: 'pimiento', x: -2, y: 70, t: 6.5, prof: 0.3, giro: 24, grande: true },
];

/** Lo que llega gratis con la extra grande. */
function Regalo() {
  return (
    <div className="absolute inset-x-0 -bottom-3 z-10 flex items-end justify-between pointer-events-none">
      <div className="pz-regalo w-[30%] -ml-2">
        <svg viewBox="-6 -6 132 92" className="w-full block" role="img" aria-label="Pan al ajo gratis">
          <path d="M8 44C6 22 26 8 58 8s54 14 52 36c-1 20-16 32-52 32S9 64 8 44Z" fill="#fff" stroke="#fff" strokeWidth="12" strokeLinejoin="round" />
          <path d="M8 44C6 22 26 8 58 8s54 14 52 36c-1 20-16 32-52 32S9 64 8 44Z" fill="#b86b24" />
          <path d="M16 42c-1-16 16-26 42-26s44 10 43 26c-1 14-14 23-43 23S17 56 16 42Z" fill="#fcd98a" />
          <path d="M26 41c2-10 14-16 32-16s31 6 32 16c0 9-12 15-32 15s-32-6-32-15Z" fill="#fdeab8" />
          <g fill="#16a34a"><path d="M36 36l7 3-6 3zM54 29l6 4-7 2zM72 35l7-1-4 5zM48 46l7 1-5 4zM66 47l6-3 1 6zM82 43l5 2-5 2z" /></g>
          <g fill="#e0a04a"><circle cx="44" cy="33" r="2" /><circle cx="63" cy="40" r="2.4" /><circle cx="77" cy="49" r="2" /><circle cx="35" cy="47" r="2" /></g>
        </svg>
      </div>
      <div className="pz-regalo w-[17%]" style={{ animationDelay: '.12s' }}>
        <svg viewBox="-6 -6 72 192" className="w-full block" role="img" aria-label="Gaseosa de litro y medio gratis">
          <path d="M22 4h16v18c0 14 16 20 16 42v104q0 8-8 8H14q-8 0-8-8V64c0-22 16-28 16-42Z" fill="#fff" stroke="#fff" strokeWidth="12" strokeLinejoin="round" />
          <path d="M22 14h16v10c0 14 16 20 16 42v102q0 8-8 8H14q-8 0-8-8V66c0-22 16-28 16-42Z" fill="#4a2413" />
          <path d="M22 14h16v10c0 6 3 11 6 16H16c3-5 6-10 6-16Z" fill="#dbeafe" />
          <rect x="19" y="2" width="22" height="13" rx="3" fill="#fbbf24" />
          <rect x="6" y="80" width="48" height="50" fill="#fbbf24" />
          <circle cx="30" cy="105" r="13" fill="#fff" />
          <path d="M13 66c0-9 4-15 8-21" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".55" />
          <g fill="#a8693f"><circle cx="20" cy="146" r="2.5" /><circle cx="36" cy="154" r="2" /><circle cx="42" cy="141" r="1.8" /><circle cx="27" cy="163" r="2" /></g>
        </svg>
      </div>
      <span className="pz-regalo absolute right-0 bottom-[46%] sm:bottom-[50%] rounded-lg bg-red-600 text-white font-titular text-xl sm:text-2xl px-3 py-1" style={{ animationDelay: '.22s', rotate: '-6deg' }}>¡Gratis!</span>
    </div>
  );
}

/** Proporción solo ilustrativa mientras falten medidas. */
const PROVISIONAL = [0.58, 0.72, 0.86, 1];

export function Tamanos() {
  const [i, setI] = useState(2);
  const completas = TAMANOS.every((t) => t.diametro);
  const mayor = Math.max(...TAMANOS.map((t) => t.diametro ?? 0));
  const escala = (k: number) => (completas ? TAMANOS[k].diametro! / mayor : PROVISIONAL[k] ?? 1);
  const t = TAMANOS[i];
  const e = escala(i);

  return (
    <Escena id="tamanos" aria-labelledby="t-tamanos" className="py-16 lg:py-24 bg-slate-50 dark:bg-white scroll-mt-16">
      <Sueltos lista={SUELTOS} />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
        <div>
          <h2 id="t-tamanos" className="pz-titulo">¿Cuánto mide cada una?</h2>
          <p className="mt-3 text-lg text-slate-600">Elige un tamaño y compáralo con los demás.</p>
          <div role="group" aria-label="Tamaños de pizza" className="mt-7 grid gap-2">
            {TAMANOS.map((x, k) => (
              <button
                key={x.nombre}
                type="button"
                aria-pressed={k === i}
                onClick={() => { vibrar(); setI(k); }}
                className={`min-h-16 px-4 sm:px-5 py-3 rounded-lg flex items-center gap-4 text-left border-2 transition-colors active:scale-[.985] ${k === i ? 'border-blue-600 bg-blue-50' : 'border-transparent hover:bg-realce'}`}
              >
                <span className="flex-1 min-w-0">
                  <span className="block font-extrabold text-slate-900 text-lg leading-tight">{x.nombre}</span>
                  <span className="block text-sm text-slate-600">{x.detalle}</span>
                </span>
                <span className="font-titular text-2xl sm:text-3xl text-slate-900 whitespace-nowrap">{x.diametro ?? '—'} cm</span>
              </button>
            ))}
          </div>
        </div>

        <figure className="w-full max-w-md mx-auto">
          <div className="relative aspect-square">
            {TAMANOS.map((x, k) => (
              <span key={x.nombre} aria-hidden="true" className={`absolute inset-x-0 bottom-0 mx-auto rounded-full border-2 border-dashed transition-colors ${k === i ? 'border-blue-600' : 'border-slate-300'}`} style={{ width: `${escala(k) * 100}%`, height: `${escala(k) * 100}%` }} />
            ))}
            <div className="absolute inset-0 origin-bottom transition-[scale] duration-500 pz-resorte" style={{ scale: `${e}` }}>
              {/* El borde de la pizza toca el círculo: el dibujo ocupa 200 de 240 */}
              <div className="absolute -inset-[10%]"><Pizza puestos={llenar(['pepperoni', 'champinon', 'aceituna', 'pepperoni', 'pimiento'])} className="w-full h-full block" /></div>
            </div>
            {t.regalo && <Regalo />}
          </div>
          <figcaption className="mt-6">
            <span className="block mx-auto h-4 border-x-2 border-slate-500 relative transition-[width] duration-500 pz-resorte" style={{ width: `${e * 100}%` }}>
              <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-0.5 bg-slate-500" />
            </span>
            <span aria-live="polite" className="block mt-2 text-center font-bold text-slate-700">
              {t.diametro ? `${t.diametro} cm de diámetro${t.regalo ? ', con pan al ajo y gaseosa gratis' : ''}` : 'Diámetro: — cm'}
            </span>
          </figcaption>
        </figure>
      </div>
    </Escena>
  );
}
