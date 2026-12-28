import { useMemo, useState } from 'react';
import { useGetCartaQuery, useGetMasVendidasQuery } from '../../services/api';
import type { PizzaPublica } from '../../types';
import { agruparCarta } from '../../utils/carta';
import { Spinner } from '../Modal';
import { TAMANOS, vibrar } from './datos';
import { Escena, Sueltos, type Suelto } from './Parallax';
import { Pizza, ingredientesDe, llenar } from './Pizza';

const SUELTOS: Suelto[] = [
  { tipo: 'tajada', x: -2, y: 8, t: 8, prof: 0.18, giro: -24, grande: true },
  { tipo: 'pina', x: 86, y: 4, t: 6, prof: 0.2, giro: 20 },
  { tipo: 'tocino', x: 45, y: 90, t: 6, prof: 0.14, giro: -12, grande: true },
  { tipo: 'aceituna', x: 96, y: 80, t: 5, prof: 0.36, grande: true },
];

/** A escala según los diámetros reales. La personal no tiene medida: su tamaño es ilustrativo. */
const MAYOR = Math.max(...TAMANOS.map((t) => t.diametro ?? 0));
const ESCALA: Record<string, number> = { Personal: 0.5, ...Object.fromEntries(TAMANOS.map((t) => [t.nombre, t.diametro ? t.diametro / MAYOR : 0.9])) };

const soles = (n: number) => `S/ ${n.toFixed(2)}`;

export function MasPedidas() {
  const top = useGetMasVendidasQuery();
  const hayTop = !!top.data?.length;
  // Sin ventas todavía (o si falla), muestra algunas de la carta sin decir que son las más pedidas
  const carta = useGetCartaQuery(undefined, { skip: top.isLoading || hayTop });
  const pizzas = useMemo<PizzaPublica[]>(() => {
    if (top.data?.length) return top.data;
    return agruparCarta((carta.data?.productos || []).filter((p) => !p.sabores && /^pizza /i.test(p.nombre)))
      .filter((g) => g.opciones[0].tamano)
      .slice(0, 5)
      .map((g) => ({ nombre: g.nombre, tamanos: g.opciones.map((o) => ({ tamano: o.tamano, precio: o.producto.precio })) }));
  }, [top.data, carta.data]);

  const [i, setI] = useState(0);
  const [tamano, setTamano] = useState('Grande');
  const pizza = pizzas[Math.min(i, pizzas.length - 1)];
  const elegido = pizza?.tamanos.find((t) => t.tamano === tamano) ?? pizza?.tamanos[pizza.tamanos.length - 1];
  const cargando = top.isLoading || (!hayTop && (carta.isLoading || carta.isUninitialized));

  return (
    <Escena id="pedidas" aria-labelledby="t-pedidas" className="py-16 lg:py-24 scroll-mt-16">
      <Sueltos lista={SUELTOS} />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-2 lg:grid-rows-[auto_1fr] gap-x-14">
          <div>
            <h2 id="t-pedidas" className="pz-titulo">{hayTop || cargando ? 'Las más pedidas' : 'Algunas de nuestras pizzas'}</h2>
            {hayTop && <p className="mt-3 text-lg text-slate-600">Las que más salieron del horno en los últimos tres meses.</p>}
          </div>

          {cargando ? (
            <div className="py-24"><Spinner label="Sacando las pizzas del horno..." /></div>
          ) : !pizza || !elegido ? (
            <div className="py-16 text-slate-600">
              <p>No pudimos cargar las pizzas. Revisa tu conexión e inténtalo otra vez.</p>
              <button onClick={() => { top.refetch(); if (!carta.isUninitialized) carta.refetch(); }} className="pz-boton mt-4 border border-slate-300 bg-white hover:bg-realce text-slate-800">Volver a cargar</button>
            </div>
          ) : (
            <>
              <div className="mt-6 lg:mt-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
                <div className="aspect-square w-full max-w-[19rem] sm:max-w-md mx-auto grid place-items-center">
                  <div className="w-full transition-[scale] duration-500 pz-resorte" style={{ scale: `${ESCALA[elegido.tamano] ?? 0.9}` }}>
                    <div key={pizza.nombre} className="pz-entra">
                      <Pizza puestos={llenar(ingredientesDe(pizza.nombre))} className="w-full block" />
                    </div>
                  </div>
                </div>
                <div role="group" aria-label={`Tamaños de la ${pizza.nombre}`} className="mt-2 flex flex-wrap justify-center gap-2">
                  {pizza.tamanos.map((t) => (
                    <button
                      key={t.tamano}
                      type="button"
                      aria-pressed={t === elegido}
                      onClick={() => { vibrar(); setTamano(t.tamano); }}
                      className={`min-h-11 px-4 rounded-lg text-sm font-bold border transition-colors active:scale-95 ${t === elegido ? 'bg-tinta text-sobre-tinta border-tinta' : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'}`}
                    >
                      {t.tamano}
                    </button>
                  ))}
                </div>
                <p aria-live="polite" className="mt-4 text-center text-slate-600 font-semibold">
                  {pizza.nombre} {elegido.tamano.toLowerCase()}
                  <span key={`${pizza.nombre}${elegido.tamano}`} className="pz-precio block font-titular text-5xl text-slate-900 mt-1">{soles(elegido.precio)}</span>
                </p>
              </div>

              <ol className="mt-8 self-start border-t-2 border-slate-300">
                {pizzas.map((p, k) => {
                  const activa = p === pizza;
                  return (
                    <li key={p.nombre} className="border-b-2 border-slate-300">
                      <button type="button" aria-pressed={activa} onClick={() => { vibrar(); setI(k); }} className="group w-full min-h-16 py-3 flex items-baseline gap-4 text-left">
                        {hayTop && <span className={`font-titular text-2xl w-7 shrink-0 ${activa ? 'text-red-600' : 'text-slate-400'}`}>{k + 1}</span>}
                        <span className="flex-1 min-w-0 sm:flex sm:items-baseline sm:justify-between sm:gap-4">
                          <span className={`block font-titular leading-none text-[clamp(1.9rem,8vw,2.7rem)] transition-[color,translate] duration-200 ${activa ? 'text-red-600 translate-x-1' : 'text-slate-800 group-hover:translate-x-1'}`}>{p.nombre}</span>
                          <span className="block mt-1 shrink-0 text-sm font-semibold text-slate-500">desde {soles(Math.min(...p.tamanos.map((t) => t.precio)))}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </div>
      </div>
    </Escena>
  );
}
