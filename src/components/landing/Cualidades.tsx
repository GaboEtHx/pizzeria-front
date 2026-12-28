import { useEffect, useRef, useState } from 'react';
import { sinMovimiento, vibrar } from './datos';
import { Arte, type Tipo } from './ingredientes';
import { Escena, Sueltos, type Suelto } from './Parallax';

/** Cada cualidad enciende sus capas de la tajada. */
const CUALIDADES = [
  {
    id: 'fresca',
    titulo: 'Fresca',
    color: 'text-red-600',
    borde: 'border-red-500',
    texto: 'La salsa sale de tomates frescos y naturales. Los ingredientes son selectos y del día.',
    capas: ['salsa'],
  },
  {
    id: 'abundante',
    titulo: 'Abundante',
    color: 'text-amber-600',
    borde: 'border-amber-500',
    texto: 'Queso e ingredientes de borde a borde. Cada tajada llega bien cargada.',
    capas: ['queso', 'arriba'],
  },
  {
    id: 'crujiente',
    titulo: 'Crujiente',
    color: 'text-blue-600',
    borde: 'border-blue-600',
    texto: 'Masa casera, delgada y hecha a mano. Es la receta original, la misma desde el 2005.',
    capas: ['masa'],
  },
];

const SUELTOS: Suelto[] = [
  { tipo: 'tomate', x: 93, y: 12, t: 6, prof: 0.2, giro: 20 },
  { tipo: 'albahaca', x: -1, y: 30, t: 5.5, prof: 0.12, giro: 40, grande: true },
  { tipo: 'cebolla', x: 95, y: 52, t: 5.5, prof: -0.1, grande: true },
  { tipo: 'queso', x: 44, y: 60, t: 5.5, prof: 0.16, giro: 14, grande: true },
  { tipo: 'champinon', x: -1, y: 88, t: 6, prof: 0.14, giro: -18, grande: true },
];

const ENCIMA: [Tipo, number, number, number][] = [
  ['pepperoni', 122, 78, 0.5], ['champinon', 190, 60, 0.48], ['pepperoni', 262, 74, 0.5], ['aceituna', 160, 118, 0.34], ['tomate', 226, 116, 0.5],
  ['albahaca', 188, 98, 0.32], ['pepperoni', 184, 168, 0.46], ['pimiento', 218, 158, 0.32], ['aceituna', 204, 208, 0.3], ['jamon', 150, 88, 0.3],
];

/** De abajo hacia arriba */
const CAPAS = ['masa', 'salsa', 'queso', 'arriba'];

/**
 * Tajada en perspectiva, separada en capas: las que van encima de la elegida se levantan
 * para dejarla ver. `--abre` va de 0 (armada) a 1 (separada).
 */
function Tajada({ activas }: { activas: string[] }) {
  const primera = CAPAS.indexOf(activas[0]);
  const ultima = CAPAS.indexOf(activas[activas.length - 1]);
  const capa = (nombre: string, orden: number) => {
    const n = CAPAS.indexOf(nombre);
    const aparte = n > ultima ? -135 : n < primera ? 45 : 0;
    return { className: 'pz-capa', style: { transform: `translateY(calc(var(--abre, 1) * ${orden + aparte}px))` } };
  };
  return (
    <svg viewBox="0 0 380 720" className="w-full h-full overflow-visible" aria-hidden="true">
      <g transform="translate(0 262)">
        <g {...capa('masa', 118)}>
          <path d="M20 64Q190-34 360 64L196 288q-6 8-12 0Z" fill="#a85a1c" transform="translate(0 17)" />
          <path d="M20 64Q190-34 360 64L196 288q-6 8-12 0Z" fill="#f0bd6e" />
          <path d="M20 64Q190-34 360 64q8 14-6 22Q190-4 28 86Q12 78 20 64Z" fill="#dd9a45" />
          <path d="M34 62Q190-24 346 62" fill="none" stroke="#f7d59b" strokeWidth="9" strokeLinecap="round" />
          <g fill="#a85a1c" opacity=".6"><ellipse cx="92" cy="48" rx="13" ry="5" transform="rotate(-22 92 48)" /><ellipse cx="206" cy="24" rx="15" ry="5" /><ellipse cx="300" cy="50" rx="12" ry="5" transform="rotate(24 300 50)" /></g>
        </g>
        <g {...capa('salsa', 58)}>
          <path d="M44 84Q190 6 336 84Q300 140 268 172Q236 216 196 270q-6 7-12 0Q150 222 116 178Q78 134 44 84Z" fill="#a01f16" transform="translate(0 7)" />
          <path d="M44 84Q190 6 336 84Q300 140 268 172Q236 216 196 270q-6 7-12 0Q150 222 116 178Q78 134 44 84Z" fill="#dc2626" />
          <g fill="#f87171" opacity=".75"><ellipse cx="130" cy="80" rx="22" ry="7" /><ellipse cx="236" cy="72" rx="28" ry="7" /><ellipse cx="190" cy="142" rx="24" ry="8" /><ellipse cx="190" cy="214" rx="11" ry="6" /></g>
        </g>
        <g {...capa('queso', 0)}>
          <path d="M48 80Q190 4 332 80L306 116q-6 26-16 6l-14 18q-8 38-20 12l-28 40q-6 28-16 14l-16 26q-6 20-14 0l-20-30q-10 26-20-14l-26-34q-14 28-22-10l-20-24q-10 14-16-14Z" fill="#d98a12" transform="translate(0 7)" />
          <path d="M48 80Q190 4 332 80L306 116q-6 26-16 6l-14 18q-8 38-20 12l-28 40q-6 28-16 14l-16 26q-6 20-14 0l-20-30q-10 26-20-14l-26-34q-14 28-22-10l-20-24q-10 14-16-14Z" fill="#fcd34d" />
          <g fill="#fef3c7" opacity=".8"><ellipse cx="146" cy="70" rx="24" ry="7" /><ellipse cx="246" cy="84" rx="20" ry="7" /><ellipse cx="184" cy="124" rx="22" ry="7" /></g>
        </g>
        <g {...capa('arriba', -48)}>
          {ENCIMA.map(([tipo, x, y, e], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${e} ${e * 0.62}) rotate(${i * 50})`}>
              <g transform="translate(-50 -40)" opacity=".35"><circle cx="50" cy="56" r="40" fill="#7c2d12" /></g>
              <g transform="translate(-50 -50)"><Arte tipo={tipo} /></g>
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}

export function Cualidades() {
  const textos = useRef<HTMLDivElement>(null);
  const escenario = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);
  const [golpe, setGolpe] = useState(0);

  useEffect(() => {
    const bloques = [...textos.current!.children] as HTMLElement[];
    const quieto = sinMovimiento();
    let cuadro = 0;
    const pintar = () => {
      cuadro = 0;
      const ancho = innerWidth >= 1024;
      // En celular la tajada ocupa la parte de arriba: se lee más abajo
      const foco = innerHeight * (ancho ? 0.5 : 0.74);
      const lejos = bloques.map((b) => { const r = b.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - foco); });
      setActual(lejos.indexOf(Math.min(...lejos)));
      if (quieto) return;
      const r = textos.current!.getBoundingClientRect();
      const abre = Math.min(1, Math.max(0.12, (innerHeight * 0.95 - r.top) / (innerHeight * 0.75)));
      escenario.current!.style.setProperty('--abre', abre.toFixed(3));
    };
    const pedir = () => { cuadro ||= requestAnimationFrame(pintar); };
    pintar();
    addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir);
    return () => { cancelAnimationFrame(cuadro); removeEventListener('scroll', pedir); removeEventListener('resize', pedir); };
  }, []);

  return (
    <Escena id="cualidades" aria-labelledby="t-cualidades" className="!overflow-clip bg-slate-50 dark:bg-white scroll-mt-16">
      <Sueltos lista={SUELTOS} />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-16 lg:pt-0 pb-2 lg:pb-16">
        <div className="lg:grid lg:grid-cols-2 lg:gap-x-16">
          <h2 id="t-cualidades" className="pz-titulo lg:pt-20">Así está hecha cada tajada</h2>
          <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2 sticky top-[4.25rem] lg:top-[4.25rem] z-10 h-[46svh] bajo:static bajo:h-72 lg:h-[calc(100svh-4.25rem)] bg-slate-50 dark:bg-white lg:bg-transparent lg:dark:bg-transparent py-2">
            <div ref={escenario} key={golpe} className={`h-full mx-auto max-w-md ${golpe ? 'pz-golpe' : ''}`}>
              <Tajada activas={CUALIDADES[actual].capas} />
            </div>
          </div>
          <div ref={textos} className="relative">
            {CUALIDADES.map((c, i) => (
              <div key={c.id} className="min-h-[46svh] lg:min-h-[72svh] flex items-center">
                <button
                  type="button"
                  aria-pressed={i === actual}
                  onClick={(e) => { vibrar(); setGolpe((n) => n + 1); e.currentTarget.parentElement!.scrollIntoView({ block: innerWidth >= 1024 ? 'center' : 'end', behavior: sinMovimiento() ? 'auto' : 'smooth' }); }}
                  className={`text-left w-full border-l-[6px] pl-5 sm:pl-7 py-2 transition-[border-color,opacity] duration-300 ${i === actual ? c.borde : 'border-transparent opacity-40 hover:opacity-70'}`}
                >
                  <span className={`block font-titular leading-none text-[clamp(3rem,13vw,6rem)] ${c.color}`}>{c.titulo}</span>
                  <span className="block mt-3 text-lg sm:text-xl leading-relaxed text-slate-600 max-w-md">{c.texto}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Escena>
  );
}
