import { useMemo, useState } from 'react';
import { useGetCartaQuery } from '../services/api';
import { agruparCarta, columnas } from '../utils/carta';
import { cuantosSabores } from '../utils/sabores';
import { Spinner } from './Modal';

/** Carta de la página pública. Sale de la misma base que usa la caja, así los precios siempre coinciden. */
export function CartaPublica() {
  const { data, isLoading, isError, refetch } = useGetCartaQuery();
  const [elegida, setElegida] = useState('');

  const secciones = useMemo(() => {
    const grupos = agruparCarta(data?.productos || []);
    return (data?.categorias || [])
      .map((c) => ({ ...c, grupos: grupos.filter((g) => g.categoryId === c.id) }))
      .filter((c) => c.grupos.length > 0);
  }, [data]);
  const actual = secciones.find((c) => c.id === elegida) || secciones[0];

  if (isLoading) return <Spinner label="Cargando la carta..." />;
  if (isError || !actual) {
    return (
      <div className="text-center text-slate-600">
        <p>No pudimos cargar la carta en este momento.</p>
        <button onClick={refetch} className="mt-3 min-h-11 px-5 rounded-xl border border-slate-300 font-bold text-sm">
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div>
      <div role="group" aria-label="Categorías de la carta" className="flex gap-2 overflow-x-auto sin-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap sm:justify-center mb-6">
        {secciones.map((c) => (
          <button
            key={c.id}
            aria-pressed={c.id === actual.id}
            onClick={() => setElegida(c.id)}
            className={`shrink-0 min-h-11 px-4 rounded-full text-sm font-bold border transition-colors ${
              c.id === actual.id ? 'bg-tinta text-sobre-tinta border-tinta' : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
            }`}
          >
            {c.icon} {c.nombre}
          </button>
        ))}
      </div>

      <ul className="grid md:grid-cols-2 gap-x-12 border-t border-slate-200 md:border-0">
        {actual.grupos.map((g) => {
          const unico = g.opciones.length === 1 && !g.opciones[0].tamano;
          const sabores = g.opciones.flatMap((o) => o.producto.sabores || []);
          const varia = sabores.some((s) => s.opciones.some((o) => o.recargo));
          return (
            <li key={g.clave} className={`py-4 border-b border-slate-200 ${unico ? 'flex items-baseline justify-between gap-4' : ''}`}>
              <h3 className="font-extrabold text-slate-900 text-lg leading-tight">
                {g.nombre}
                {sabores.length > 0 && (
                  <span className="block text-sm font-medium text-slate-600 mt-0.5">
                    Elige {cuantosSabores(...sabores)}
                    {varia && '. Desde estos precios: se cobra el sabor más caro'}
                  </span>
                )}
              </h3>
              {unico ? (
                <span className="font-bold text-slate-900 whitespace-nowrap">S/ {g.opciones[0].producto.precio.toFixed(2)}</span>
              ) : (
                <dl className={`grid ${columnas(g)} gap-2 mt-2`}>
                  {g.opciones.map((o) => (
                    <div key={o.producto.id}>
                      <dt className="text-xs text-slate-500">{o.tamano || 'Única'}</dt>
                      <dd className="font-bold text-slate-800 text-[15px] whitespace-nowrap">S/ {o.producto.precio.toFixed(2)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
