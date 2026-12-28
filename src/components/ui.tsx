import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { MapPin } from 'lucide-react';
import type { Venta } from '../types';
import { saldoDe } from '../utils/formato';

export const campo =
  'w-full min-h-11 border border-slate-300 rounded-xl px-3.5 py-2 text-sm bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600';
export const etiqueta = 'block text-sm font-semibold text-slate-600 mb-1.5';
export const tarjeta = 'bg-white rounded-2xl border border-slate-200';

const VARIANTES = {
  primario: 'bg-blue-600 hover:bg-blue-700 text-white',
  secundario: 'bg-white hover:bg-realce text-slate-700 border border-slate-300',
  peligro: 'bg-white hover:bg-red-50 text-red-600 border border-red-200',
  cobrar: 'bg-emerald-600 hover:bg-emerald-700 text-white',
};

export function Boton({
  variante = 'primario',
  className = '',
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: keyof typeof VARIANTES }) {
  return (
    <button
      {...p}
      className={`min-h-11 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:pointer-events-none ${VARIANTES[variante]} ${className}`}
    />
  );
}

/** Botón de solo ícono; `label` lo anuncia a lectores de pantalla. */
export function BotonIcono({
  label,
  tono = 'neutro',
  className = '',
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tono?: 'neutro' | 'azul' | 'rojo' }) {
  const c = { neutro: 'text-slate-500 hover:bg-slate-100', azul: 'text-blue-700 hover:bg-blue-50', rojo: 'text-red-600 hover:bg-red-50' }[tono];
  return (
    <button
      {...p}
      aria-label={label}
      title={label}
      className={`w-11 h-11 shrink-0 rounded-xl inline-flex items-center justify-center transition-colors disabled:opacity-30 ${c} ${className}`}
    />
  );
}

/** Opciones excluyentes en una fila. Si no caben, se desliza hacia los lados. */
export function Opciones<T extends string>({
  valor,
  onChange,
  opciones,
  label,
  llenar = false,
}: {
  valor: T;
  onChange: (v: T) => void;
  opciones: { id: T; texto: ReactNode }[];
  label: string;
  llenar?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto sin-scrollbar">
      {opciones.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={valor === o.id}
          onClick={() => onChange(o.id)}
          className={`min-h-10 px-3.5 rounded-lg text-sm font-semibold whitespace-nowrap inline-flex items-center justify-center gap-2 transition-colors ${llenar ? 'flex-1' : 'shrink-0'} ${
            valor === o.id ? 'bg-white dark:bg-slate-100 text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}

/** De dónde salió una venta: un mensaje de WhatsApp, el pedido de un mozo o directo en caja. */
export function Origen({ venta: { mozo, origen } }: { venta: { mozo?: string | null; origen?: string | null } }) {
  const [texto, clase] =
    origen === 'whatsapp' ? ['Por WhatsApp', 'bg-green-100 text-green-800'] : mozo ? ['Por Mozo', 'bg-emerald-50 text-emerald-700'] : ['Por Caja', 'bg-slate-100 text-slate-700'];
  return (
    <span title={mozo ? `Tomado por ${mozo}` : undefined} className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-md whitespace-nowrap ${clase}`}>
      {texto}
    </span>
  );
}

/** Pendiente, pagado, o cuánto falta si después de pagar se agregó algo. */
export function EstadoPago({ venta }: { venta: Venta }) {
  const saldo = saldoDe(venta);
  const [texto, clase] =
    saldo <= 0 ? ['Pagado', 'bg-emerald-50 text-emerald-700'] : [venta.montoPagado ? `Falta ${saldo.toFixed(2)}` : 'Pendiente de pago', 'bg-amber-50 text-amber-800'];
  return <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-md whitespace-nowrap ${clase}`}>{texto}</span>;
}

/** Abre el punto del mapa que mandó el cliente. Solo enlaces web: el texto viene de fuera. */
export function VerMapa({ enlace }: { enlace?: string | null }) {
  if (!enlace || !/^https?:\/\//i.test(enlace)) return null;
  return (
    <a href={enlace} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 min-h-9 text-sm font-semibold text-blue-600">
      <MapPin size={16} /> Ver en el mapa
    </a>
  );
}

export function Titulo({ children, detalle, acciones }: { children: ReactNode; detalle?: ReactNode; acciones?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">{children}</h2>
        {detalle && <p className="text-sm text-slate-500 mt-0.5">{detalle}</p>}
      </div>
      {acciones && <div className="flex gap-2 sm:shrink-0">{acciones}</div>}
    </div>
  );
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="text-center text-sm text-slate-500 py-10 px-4">{children}</p>;
}
