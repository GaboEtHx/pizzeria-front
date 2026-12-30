import { useId } from 'react';
import { ingredientesDe } from './landing/Pizza';
import { Arte } from './landing/ingredientes';

const punto = (g: number, r: number) => `${(r * Math.cos((g * Math.PI) / 180)).toFixed(1)} ${(r * Math.sin((g * Math.PI) / 180)).toFixed(1)}`;

/** La pizza que se está armando, dividida en partes: cada sabor llena la suya con sus ingredientes. */
export function PizzaSabores({ sabores, cantidad, className }: { sabores: string[]; cantidad: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  // Las partes son iguales entre los sabores elegidos, como en la cocina
  const partes = Math.max(2, sabores.length || cantidad);
  const ancho = 360 / partes;
  return (
    <svg viewBox="-104 -104 208 208" className={className} role="img" aria-label={sabores.length ? `Pizza de ${sabores.join(', ')}` : 'Pizza sin sabores'}>
      <circle r="100" fill="#b86b24" />
      <circle r="96" fill="#eab464" />
      <circle r="84" fill="#c2281d" />
      <circle r="80" fill="#e8d3a6" />
      {Array.from({ length: partes }, (_, i) => {
        const desde = -90 + i * ancho;
        const cuna = `M0 0L${punto(desde, 80)}A80 80 0 ${ancho > 180 ? 1 : 0} 1 ${punto(desde + ancho, 80)}Z`;
        const sabor = sabores[i];
        if (!sabor) return null;
        const tipos = ingredientesDe(sabor);
        // Tres filas de ingredientes, de la punta al borde
        const sitios = [[26, 1], [47, partes > 2 ? 2 : 3], [67, partes > 2 ? 3 : 5]].flatMap(([r, n]) => Array.from({ length: n }, (_, k) => ({ r, g: desde + (ancho * (k + 0.5)) / n })));
        return (
          <g key={`${i}${sabor}${partes}`} clipPath={`url(#${id}${i})`}>
            <clipPath id={`${id}${i}`}><path d={cuna} /></clipPath>
            <path d={cuna} fill="#fcd34d" />
            {sitios.map(({ r, g }, k) => {
              const [x, y] = punto(g, r).split(' ');
              return (
                <g key={k} transform={`translate(${x} ${y}) rotate(${k * 67}) scale(.29)`}>
                  <g className="salta"><g transform="translate(-50 -50)"><Arte tipo={tipos[k % tipos.length]} /></g></g>
                </g>
              );
            })}
          </g>
        );
      })}
      <g stroke="#92400e" strokeWidth="2" opacity=".55">
        {Array.from({ length: partes }, (_, i) => <path key={i} d={`M0 0L${punto(-90 + i * ancho, 98)}`} />)}
      </g>
    </svg>
  );
}
