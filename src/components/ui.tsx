import { forwardRef, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { Banknote, CheckCircle2, Clock3, CreditCard, HandPlatter, MapPin, MessageCircle, Search, Smartphone, Split, Store, X, type LucideIcon } from 'lucide-react';
import type { Venta } from '../types';
import { nombreMetodo, saldoDe } from '../utils/formato';
import { useConteo } from '../utils/animar';

export const campo =
  'w-full min-h-11 border border-slate-300 rounded-xl px-3.5 py-2 text-sm font-medium bg-white text-slate-800 placeholder:text-slate-500 placeholder:font-normal focus:outline-none focus:ring-4 focus:ring-marca/15 focus:border-marca';
export const etiqueta = 'block text-sm font-bold text-slate-700 mb-1.5';
export const tarjeta = 'bg-white rounded-2xl [box-shadow:var(--sombra)]';

const VARIANTES = {
  primario: 'bg-marca hover:bg-marca-fuerte text-white',
  secundario: 'bg-white hover:bg-marca-suave text-slate-800 border border-slate-300',
  peligro: 'bg-white hover:bg-red-50 text-red-600 border border-red-200',
  cobrar: 'bg-albahaca hover:bg-albahaca-fuerte text-white',
  alerta: 'bg-red-600 hover:bg-red-700 text-white',
};

export const Boton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variante?: keyof typeof VARIANTES }>(function Boton(
  { variante = 'primario', className = '', ...p },
  ref,
) {
  return (
    <button
      ref={ref}
      {...p}
      className={`min-h-11 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:pointer-events-none ${VARIANTES[variante]} ${className}`}
    />
  );
});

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
  const grupo = useRef<HTMLDivElement>(null);
  const [marca, setMarca] = useState<{ left: number; width: number } | null>(null);
  // La marca azul se desliza hasta la opción elegida
  useLayoutEffect(() => {
    const medir = () => {
      const b = grupo.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (b) setMarca((m) => (m?.left === b.offsetLeft && m.width === b.offsetWidth ? m : { left: b.offsetLeft, width: b.offsetWidth }));
    };
    medir();
    const o = new ResizeObserver(medir);
    grupo.current?.querySelectorAll('button').forEach((b) => o.observe(b));
    return () => o.disconnect();
  }, [valor, opciones.length]);
  return (
    <div ref={grupo} role="group" aria-label={label} className="relative flex gap-1 p-1 bg-slate-200 rounded-xl overflow-x-auto sin-scrollbar">
      {marca && <span aria-hidden="true" className="absolute left-0 inset-y-1 rounded-lg bg-marca transition-[transform,width] duration-200 ease-out" style={{ width: marca.width, transform: `translateX(${marca.left}px)` }} />}
      {opciones.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={valor === o.id}
          onClick={() => onChange(o.id)}
          className={`relative min-h-10 px-3.5 rounded-lg text-sm font-bold whitespace-nowrap inline-flex items-center justify-center gap-2 ${llenar ? 'flex-1' : 'shrink-0'} ${
            valor === o.id ? 'text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}

const SELLO = 'inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md whitespace-nowrap';

/** De dónde salió una venta: un mensaje de WhatsApp, el pedido de un mozo o directo en caja. */
export function Origen({ venta: { mozo, origen } }: { venta: { mozo?: string | null; origen?: string | null } }) {
  const [texto, clase, Icono]: [string, string, LucideIcon] =
    origen === 'whatsapp'
      ? ['Por WhatsApp', 'bg-albahaca-suave text-albahaca-texto', MessageCircle]
      : mozo
        ? ['Por Mozo', 'bg-marca-suave text-marca-texto', HandPlatter]
        : ['Por Caja', 'bg-slate-100 text-slate-700', Store];
  return (
    <span title={mozo ? `Tomado por ${mozo}` : undefined} className={`${SELLO} ${clase}`}>
      <Icono size={13} /> {texto}
    </span>
  );
}

/** Pendiente, pagado, o cuánto falta si después de pagar se agregó algo. */
export function EstadoPago({ venta }: { venta: Venta }) {
  const saldo = saldoDe(venta);
  const pagado = saldo <= 0;
  return (
    <span key={String(pagado)} className={`${SELLO} ${pagado ? 'bg-albahaca-suave text-albahaca-texto' : 'bg-amber-100 text-amber-800'}`}>
      {pagado ? <CheckCircle2 size={13} /> : <Clock3 size={13} />}
      {pagado ? 'Pagado' : venta.montoPagado ? `Falta ${saldo.toFixed(2)}` : 'Pendiente de pago'}
    </span>
  );
}

/** Cada método de pago con su ícono y su color, igual en todas las pantallas. */
const METODO: Record<string, { icono: LucideIcon; color: string }> = {
  efectivo: { icono: Banknote, color: '#0a8a4b' },
  yape: { icono: Smartphone, color: '#8a2f9b' },
  plin: { icono: Smartphone, color: '#0a87a8' },
  tarjeta: { icono: CreditCard, color: '#d9480f' },
  mixto: { icono: Split, color: '#56678b' },
};
export const colorMetodo = (id: string) => (METODO[id] || METODO.mixto).color;
export function IconoMetodo({ id, className = 'w-8 h-8' }: { id: string; className?: string }) {
  const { icono: Icono, color } = METODO[id] || METODO.mixto;
  return (
    <span aria-hidden="true" className={`shrink-0 rounded-lg inline-flex items-center justify-center text-white ${className}`} style={{ backgroundColor: color }}>
      <Icono size={18} />
    </span>
  );
}

/** Los métodos como botones, para no abrir una lista. */
export function ElegirMetodo({ valor, onChange, ids, label }: { valor: string; onChange: (id: string) => void; ids: string[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${ids.length}, minmax(0, 1fr))` }}>
      {ids.map((id) => (
        <button
          key={id}
          type="button"
          aria-pressed={valor === id}
          onClick={() => onChange(id)}
          className={`min-w-0 pt-2 pb-1.5 rounded-xl border-2 flex flex-col items-center gap-1 text-[12px] font-bold ${
            valor === id ? 'border-marca bg-marca-suave text-marca-texto' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
          }`}
        >
          <IconoMetodo id={id} className="w-8 h-8" />
          <span className="truncate max-w-full px-0.5">{nombreMetodo(id)}</span>
        </button>
      ))}
    </div>
  );
}

/** Reparto de un pago mixto: la barra se llena hasta cuadrar con el total. */
export function Cuadre({ falta, total, m }: { falta: number; total: number; m: (n: number) => string }) {
  const lleno = total > 0 ? Math.min(100, ((total - falta) / total) * 100) : 0;
  return (
    <div role="status">
      <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
        <div className={`h-full rounded-full transition-[width,background-color] duration-300 ${falta === 0 ? 'bg-albahaca' : falta < 0 ? 'bg-red-500' : 'bg-sol-fuerte'}`} style={{ width: `${lleno}%` }} />
      </div>
      <p className={`text-sm font-bold text-right mt-1 ${falta === 0 ? 'text-albahaca-texto' : 'text-red-600'}`}>{falta === 0 ? 'Los montos cuadran con el total' : falta > 0 ? `Falta ${m(falta)}` : `Sobra ${m(-falta)}`}</p>
    </div>
  );
}

export function Monto({ n, moneda, className = '' }: { n: number; moneda: string; className?: string }) {
  return (
    <span className={`font-titular whitespace-nowrap tabular-nums ${className}`}>
      {moneda} {useConteo(n).toFixed(2)}
    </span>
  );
}

export function Buscador({ onBorrar, className = '', ...p }: InputHTMLAttributes<HTMLInputElement> & { onBorrar: () => void }) {
  return (
    <div className={`relative ${className}`}>
      <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
      <input {...p} type="search" enterKeyHint="search" className={`${campo} pl-10 pr-11 [&::-webkit-search-cancel-button]:hidden`} />
      {!!p.value && (
        <BotonIcono type="button" label="Borrar búsqueda" onClick={onBorrar} className="absolute right-0 top-0">
          <X size={18} />
        </BotonIcono>
      )}
    </div>
  );
}

/** Categorías de la carta con su ícono grande. */
export function Categorias({ valor, onChange, categorias, className = '' }: { valor: string; onChange: (id: string) => void; categorias: { id: string; nombre: string; icon: string }[]; className?: string }) {
  return (
    <div role="group" aria-label="Categorías" className={`flex gap-1.5 overflow-x-auto sin-scrollbar ${className}`}>
      {[{ id: '', nombre: 'Todo', icon: '📋' }, ...categorias].map((c) => (
        <button
          key={c.id}
          aria-pressed={valor === c.id}
          onClick={() => onChange(c.id)}
          className={`shrink-0 pc:flex-1 min-w-[4.6rem] px-2 pt-1.5 pb-1 rounded-xl text-[12px] font-bold flex flex-col items-center gap-0.5 whitespace-nowrap ${
            valor === c.id ? 'bg-marca text-white' : 'bg-white text-slate-700 hover:bg-marca-suave'
          }`}
        >
          <span aria-hidden="true" className="text-xl leading-tight">{c.icon}</span>
          {c.nombre.replace(/^Pizzas\s+/i, '')}
        </button>
      ))}
    </div>
  );
}

/** Aviso dentro de una pantalla. */
export function Aviso({ tono = 'amarillo', icono: Icono, children, className = '' }: { tono?: 'amarillo' | 'rojo' | 'verde'; icono?: LucideIcon; children: ReactNode; className?: string }) {
  const c = { amarillo: 'bg-amber-100 text-amber-800', rojo: 'bg-red-50 text-red-800', verde: 'bg-albahaca-suave text-albahaca-texto' }[tono];
  return (
    <div className={`${c} rounded-xl px-3.5 py-2.5 text-sm flex items-start gap-2.5 ${className}`}>
      {Icono && <Icono size={18} className="shrink-0 mt-px" />}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Encabezado de una ventana. */
export function TituloVentana({ children, detalle, onClose }: { children: ReactNode; detalle?: ReactNode; onClose: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="min-w-0">
        <h3 className="font-titular text-2xl leading-tight text-slate-900">{children}</h3>
        {detalle && <p className="text-sm text-slate-600 mt-0.5">{detalle}</p>}
      </div>
      <BotonIcono label="Cerrar" onClick={onClose} className="-mr-2 -mt-1.5">
        <X size={20} />
      </BotonIcono>
    </div>
  );
}

/** Abre el punto del mapa que mandó el cliente. Solo enlaces web: el texto viene de fuera. */
export function VerMapa({ enlace }: { enlace?: string | null }) {
  if (!enlace || !/^https?:\/\//i.test(enlace)) return null;
  return (
    <a href={enlace} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 min-h-9 text-sm font-semibold text-marca-texto">
      <MapPin size={16} /> Ver en el mapa
    </a>
  );
}

export function Titulo({ children, detalle, acciones }: { children: ReactNode; detalle?: ReactNode; acciones?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-titular text-[1.75rem] sm:text-[2rem] leading-none text-slate-900">{children}</h2>
        {detalle && <p className="text-sm text-slate-600 mt-1.5">{detalle}</p>}
      </div>
      {acciones && <div className="flex gap-2 sm:shrink-0">{acciones}</div>}
    </div>
  );
}

export function Vacio({ children, icono: Icono, accion }: { children: ReactNode; icono?: LucideIcon; accion?: ReactNode }) {
  return (
    <div className="text-center text-slate-600 py-10 px-4">
      {Icono && (
        <span className="w-16 h-16 mx-auto mb-3 rounded-full bg-sol text-sobre-sol flex items-center justify-center">
          <Icono size={28} />
        </span>
      )}
      <p className="text-sm font-medium">{children}</p>
      {accion && <div className="mt-4">{accion}</div>}
    </div>
  );
}

/** Pizza girando mientras carga. */
export function Cargando({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 text-slate-600 py-12" role="status">
      <img src="/brand/logo-g.png" alt="" className="gira w-14" />
      {label && <span className="text-sm font-semibold">{label}</span>}
    </div>
  );
}
