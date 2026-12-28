import { useState } from 'react';
import { Blend, X } from 'lucide-react';
import type { Producto } from '../types';
import { cabenSabores, cuantosSabores, porciones, precioCon } from '../utils/sabores';
import { Modal } from './Modal';
import { Boton, BotonIcono } from './ui';

interface Props {
  producto: Producto;
  /** Los que ya tenía, al cambiarlos desde el pedido */
  inicial?: string[];
  moneda: string;
  onListo: (sabores: string[]) => void;
  onClose: () => void;
}

/** Ventana para armar una pizza de varios sabores. Se puede repetir uno para que ocupe más partes. */
export function ElegirSabores({ producto: p, inicial = [], moneda, onListo, onClose }: Props) {
  const [van, setVan] = useState<string[]>(inicial);
  const config = p.sabores!;
  const { cantidad, opciones } = config;
  const listo = cabenSabores(van.length, config);
  const faltan = cantidad - van.length;

  return (
    <Modal open onClose={onClose} wide>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 flex items-center gap-2"><Blend size={20} className="text-amber-700 shrink-0" /> {p.nombre}</h3>
          <p className="text-sm text-slate-600" role="status">
            {listo ? `${porciones(van).join(', ')}${faltan > 0 ? '. Puedes agregar más.' : ''}` : `Elige ${van.length ? `${(config.minimo ?? cantidad) - van.length} más` : cuantosSabores(config)}. Toca uno dos veces para repetirlo.`}
          </p>
        </div>
        <BotonIcono label="Cerrar" onClick={onClose} className="-mr-2 -mt-1">
          <X size={20} />
        </BotonIcono>
      </div>

      <div className="sticky -top-5 sm:-top-6 z-10 bg-elevado -mx-5 sm:-mx-6 px-5 sm:px-6 py-3 -mt-3 mb-1 grid grid-cols-2 gap-2">
        {Array.from({ length: cantidad }, (_, i) =>
          van[i] ? (
            <button key={i} onClick={() => setVan(van.filter((_, n) => n !== i))} aria-label={`Quitar ${van[i]}`} className="min-h-11 pl-3 pr-2 rounded-xl bg-emerald-50 text-emerald-800 text-sm font-bold flex items-center justify-between gap-2 text-left">
              {van[i]} <X size={16} className="shrink-0" />
            </button>
          ) : (
            <span key={i} className="min-h-11 px-3 rounded-xl border border-dashed border-slate-300 text-sm text-slate-500 flex items-center">Sabor {i + 1}{i >= (config.minimo ?? cantidad) && ' (opcional)'}</span>
          ),
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {opciones.map((o) => {
          const n = van.filter((s) => s === o.nombre).length;
          return (
            <button
              key={o.nombre}
              disabled={faltan <= 0}
              onClick={() => setVan([...van, o.nombre])}
              className={`min-h-12 px-3 py-1.5 rounded-xl border text-sm font-semibold text-left flex items-center justify-between gap-2 transition-colors disabled:opacity-60 ${
                n ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-300 bg-white text-slate-800 hover:border-blue-400'
              }`}
            >
              <span className="min-w-0 break-words">
                {o.nombre}
                {o.recargo > 0 && <span className="block text-xs font-medium text-slate-500">+{o.recargo.toFixed(2)}</span>}
              </span>
              {n > 0 && <span className="shrink-0 min-w-5 h-5 px-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center">{n}</span>}
            </button>
          );
        })}
      </div>

      <div className="sticky bottom-[calc(-1.25rem-env(safe-area-inset-bottom))] sm:-bottom-6 -mx-5 sm:-mx-6 px-5 sm:px-6 pt-3 mt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 -mb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:-mb-6 bg-elevado">
        <Boton variante="cobrar" disabled={!listo} onClick={() => onListo(van)} className="w-full min-h-12 text-base">
          {inicial.length ? 'Guardar sabores' : 'Agregar al pedido'} ({moneda} {precioCon(p, van).toFixed(2)})
        </Boton>
      </div>
    </Modal>
  );
}
