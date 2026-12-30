import { useState } from 'react';
import { X } from 'lucide-react';
import type { Producto } from '../types';
import { cabenSabores, cuantosSabores, porciones, precioCon } from '../utils/sabores';
import { Modal } from './Modal';
import { Boton, TituloVentana } from './ui';
import { PizzaSabores } from './PizzaSabores';
import { Dibujo } from './Dibujo';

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
      <TituloVentana onClose={onClose}>{p.nombre}</TituloVentana>

      <div className="sticky -top-5 sm:-top-6 z-10 bg-elevado -mx-5 sm:-mx-6 px-5 sm:px-6 pb-3 pt-2 -mt-3 flex items-center gap-4">
        <PizzaSabores sabores={van} cantidad={cantidad} className="w-28 h-28 sm:w-44 sm:h-44 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-700 mb-2" role="status">
            {listo ? `${porciones(van).join(', ')}${faltan > 0 ? '. Puedes agregar más.' : ''}` : `Elige ${van.length ? `${(config.minimo ?? cantidad) - van.length} más` : cuantosSabores(config)}. Toca uno dos veces para repetirlo.`}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {Array.from({ length: cantidad }, (_, i) =>
              van[i] ? (
                <button key={`${i}${van[i]}`} onClick={() => setVan(van.filter((_, n) => n !== i))} aria-label={`Quitar ${van[i]}`} className="entra min-h-10 pl-3 pr-2 rounded-xl bg-sol text-sobre-sol text-sm font-bold flex items-center justify-between gap-2 text-left">
                  <span className="truncate">{van[i]}</span> <X size={16} className="shrink-0" />
                </button>
              ) : (
                <span key={i} className="min-h-10 px-3 rounded-xl border-2 border-dashed border-slate-300 text-sm text-slate-600 flex items-center">Sabor {i + 1}{i >= (config.minimo ?? cantidad) && ' (opcional)'}</span>
              ),
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
        {opciones.map((o) => {
          const n = van.filter((s) => s === o.nombre).length;
          return (
            <button
              key={o.nombre}
              disabled={faltan <= 0}
              onClick={() => setVan([...van, o.nombre])}
              className={`relative min-h-14 pl-1.5 pr-2.5 py-1 rounded-xl text-sm font-bold text-left flex items-center gap-1.5 ${
                n ? 'bg-sol text-sobre-sol' : 'bg-slate-100 text-slate-900 hover:bg-marca-suave disabled:opacity-60'
              }`}
            >
              <Dibujo nombre={o.nombre} categoria="Pizza" className="w-10 h-10" />
              <span className="min-w-0 break-words leading-tight">
                {o.nombre}
                {o.recargo > 0 && <span className="block text-[13px] font-semibold">+{o.recargo.toFixed(2)}</span>}
              </span>
              {n > 0 && <span key={n} className="salta absolute -top-1.5 -right-1 min-w-6 h-6 px-1 rounded-full bg-sobre-sol text-white text-[13px] font-extrabold flex items-center justify-center">{n}</span>}
            </button>
          );
        })}
      </div>

      <div className="sticky bottom-[calc(-1.25rem-env(safe-area-inset-bottom))] sm:-bottom-6 -mx-5 sm:-mx-6 px-5 sm:px-6 pt-3 mt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 -mb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:-mb-6 bg-elevado">
        <Boton variante="cobrar" disabled={!listo} onClick={() => onListo(van)} className="ancho w-full min-h-[3.25rem] !text-[17px]">
          {inicial.length ? 'Guardar sabores' : 'Agregar al pedido'} ({moneda} {precioCon(p, van).toFixed(2)})
        </Boton>
      </div>
    </Modal>
  );
}
