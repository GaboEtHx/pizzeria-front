import { forwardRef, useId } from 'react';
import { Arte, type Tipo } from './ingredientes';

export interface Puesto {
  tipo: Tipo;
  /** Si cambia, el ingrediente vuelve a caer. */
  id: number | string;
  cae?: boolean;
}

/** Cuántos ingredientes entran sin encimarse demasiado. */
export const PUESTOS = 24;

/** Reparte como las semillas de un girasol: parejo y sin filas. */
export function lugar(i: number) {
  const r = 73 * Math.sqrt((i + 0.6) / PUESTOS);
  const a = i * 2.39996;
  return { x: r * Math.cos(a), y: r * Math.sin(a), giro: (i * 67) % 360, escala: 0.27 + ((i * 7) % 5) * 0.012 };
}

/** Repite los tipos hasta llenar `n` puestos. */
export const llenar = (tipos: Tipo[], n = 18): (Puesto | undefined)[] => Array.from({ length: n }, (_, i) => ({ tipo: tipos[i % tipos.length], id: i }));

const DESDE = -78;
const HASTA = -33;
const punto = (g: number, r: number) => `${(r * Math.cos((g * Math.PI) / 180)).toFixed(2)} ${(r * Math.sin((g * Math.PI) / 180)).toFixed(2)}`;
const CUNA = `M0 0L${punto(DESDE, 150)}L${punto(HASTA, 150)}Z`;
const BORDE = 'M0-98C28-100 58-86 76-62S101-22 98 4S84 60 60 78S18 100-6 98S-62 82-80 58S-100 16-98-10S-82-62-58-80S-24-97 0-98Z';

function Encima({ puesto, x, y, giro, escala }: { puesto: Puesto } & ReturnType<typeof lugar>) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${escala})`}>
      <g className={puesto.cae ? 'pz-cae' : undefined}>
        <g transform="translate(-50 -50)">
          <ellipse cx="53" cy="56" rx="42" ry="40" fill="#92400e" opacity=".28" />
          <Arte tipo={puesto.tipo} />
        </g>
      </g>
    </g>
  );
}

/** Sitios de la tajada suelta, para que ningún ingrediente salga cortado. */
const EN_TAJADA = [
  { x: -13, y: -66, giro: 15, escala: 0.25 },
  { x: 13, y: -60, giro: -20, escala: 0.25 },
  { x: -1, y: -38, giro: 40, escala: 0.24 },
];

/** Pizza vista desde arriba. Sin clases ni fuentes, para poder usarla también como textura de la caja 3D. */
export const Pizza = forwardRef<SVGSVGElement, { puestos: (Puesto | undefined)[]; tajadaFuera?: boolean; soloTajada?: boolean; className?: string }>(function Pizza(
  { puestos, tajadaFuera = false, soloTajada = false, className },
  ref,
) {
  const id = useId().replace(/:/g, '');
  const entera = (
    <>
      <path d={BORDE} fill="#b86b24" />
      <path d={BORDE} fill="#e0a04a" transform="scale(.975) rotate(4)" />
      <path d={BORDE} fill="#f0bd6e" transform="scale(.93) rotate(12)" />
      <g fill="#a85a1c" opacity=".55">
        {[12, 58, 97, 141, 188, 233, 268, 301, 339].map((g, i) => (
          <ellipse key={g} rx={4 + (i % 3) * 2} ry={2.4} transform={`rotate(${g}) translate(90 0) rotate(90)`} />
        ))}
      </g>
      <path d={BORDE} fill="#c2281d" transform="scale(.855) rotate(30)" />
      <path d={BORDE} fill="#fbbf24" transform="scale(.82) rotate(75)" />
      <path d={BORDE} fill="#fcd34d" transform="scale(.77) rotate(120)" />
      <g fill="#fde68a">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <ellipse key={i} rx={9 + (i % 4) * 3} ry={6 + (i % 3) * 2} transform={`rotate(${i * 41}) translate(${18 + ((i * 17) % 46)} 0) rotate(${i * 30})`} />
        ))}
      </g>
      {!soloTajada && puestos.map((p, i) => p && <Encima key={`${i}-${p.id}`} puesto={p} {...lugar(i)} />)}
      <g stroke="#92400e" strokeWidth="1.1" opacity=".5">
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${punto(DESDE + i * 45, 96)}L${punto(DESDE + 180 + i * 45, 96)}`} />
        ))}
      </g>
    </>
  );
  // Una sola tajada, con la punta hacia abajo
  if (soloTajada) {
    return (
      <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox="-60 -109 120 120" className={className} aria-hidden="true">
        <defs><clipPath id={`${id}t`}><path d={CUNA} /></clipPath></defs>
        <g transform={`rotate(${-90 - (DESDE + HASTA) / 2})`}>
          <g clipPath={`url(#${id}t)`}>{entera}</g>
        </g>
        {EN_TAJADA.map((l, i) => puestos[i] && <Encima key={i} puesto={puestos[i]!} {...l} />)}
      </svg>
    );
  }
  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox="-120 -120 240 240" className={className} aria-hidden="true" style={{ overflow: 'visible' }}>
      <defs>
        <clipPath id={`${id}t`}><path d={CUNA} /></clipPath>
        <clipPath id={`${id}r`}><path clipRule="evenodd" d={`M-160-160H160V160H-160Z${CUNA}`} /></clipPath>
      </defs>
      <g clipPath={`url(#${id}r)`}>{entera}</g>
      <g className="pz-tajada" style={tajadaFuera ? { transform: 'translate(15px, -23px) rotate(5deg)' } : undefined}>
        <g clipPath={`url(#${id}t)`}>{entera}</g>
      </g>
    </svg>
  );
});

/** Dibujo de cada sabor. Es solo ilustración: cambia aquí los ingredientes que no coincidan con la receta. */
const POR_SABOR: [RegExp, Tipo[]][] = [
  [/margarita|margherita|napolitana/i, ['tomate', 'albahaca', 'tomate']],
  [/tocino/i, ['tocino', 'pepperoni']],
  [/haw|tropical/i, ['pina', 'jamon']],
  [/caribe/i, ['pina', 'jamon', 'tocino']],
  [/pepperoni|salame/i, ['pepperoni']],
  [/champi/i, ['champinon']],
  [/br[oó]coli/i, ['brocoli', 'champinon']],
  [/vegetariana|mediterr/i, ['tomate', 'aceituna', 'pimiento', 'champinon', 'cebolla']],
  [/pollo|chicken|milanesa/i, ['pollo', 'champinon']],
  [/bolo[gñ]n?esa|carne|lomito|mexicana|criolla/i, ['carne', 'cebolla', 'tomate']],
  [/at[uú]n/i, ['cebolla', 'aceituna']],
  [/mo[zc]+arel|queso/i, ['queso']],
  [/americana|alemana|continental|queen/i, ['jamon', 'champinon']],
];
export const ingredientesDe = (nombre: string): Tipo[] => POR_SABOR.find(([r]) => r.test(nombre))?.[1] ?? ['pepperoni', 'aceituna', 'pimiento', 'champinon', 'jamon'];
