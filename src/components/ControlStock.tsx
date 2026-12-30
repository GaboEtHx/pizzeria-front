import { useEffect, useState, type FormEvent } from 'react';
import { Plus, TriangleAlert } from 'lucide-react';
import { useCreateGastoMutation, useGuardarStockMutation } from '../services/api';
import type { FilaStock } from '../types';
import { mensajeError } from '../utils/formato';
import { useCabeTabla } from '../utils/pantalla';
import { Aviso, Boton, campo, etiqueta, tarjeta } from './ui';
import { useToast } from './Toast';

const inputCorto = `${campo} !w-20 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`;

/** 3.625 → "3 y 5 tajadas". Solo la masa grande tiene tajadas: de cada una salen 8 personales. */
const partes = (n: number) => ({ enteras: Math.floor(n), tajadas: Math.round((n - Math.floor(n)) * 8) });
const tajadasTxt = (t: number) => `${t} ${t === 1 ? 'tajada' : 'tajadas'}`;
function cantidad(n: number) {
  const { enteras, tajadas } = partes(n);
  if (!tajadas) return String(enteras);
  return enteras ? `${enteras} y ${tajadasTxt(tajadas)}` : tajadasTxt(tajadas);
}
/** De qué pizzas salió lo vendido de la masa grande. */
function detalle(f: FilaStock) {
  if (!f.personales && !f.extraGrandes) return '';
  const grandes = f.vendido - (f.extraGrandes || 0) - (f.personales || 0) / 8;
  return [
    grandes > 0 && `${grandes} ${grandes === 1 ? 'grande' : 'grandes'}`,
    f.extraGrandes ? `${f.extraGrandes} extra ${f.extraGrandes === 1 ? 'grande' : 'grandes'}` : '',
    f.personales ? `${f.personales} ${f.personales === 1 ? 'personal' : 'personales'}` : '',
  ]
    .filter(Boolean)
    .join(', ');
}

/** Stock del día de masas o de gaseosas: lo de ayer + lo que entra hoy − lo que sale. */
export function ControlStock({
  tipo,
  fecha,
  filas,
  cerrada,
  onPendiente,
}: {
  tipo: 'masas' | 'gaseosas';
  fecha: string;
  filas: FilaStock[];
  cerrada: boolean;
  /** Avisa si hay cantidades escritas sin guardar. */
  onPendiente: (pendiente: boolean) => void;
}) {
  const [guardar, { isLoading: guardando }] = useGuardarStockMutation();
  const [escrito, setEscrito] = useState<Record<string, string>>({});
  const [comprando, setComprando] = useState(false);
  const cabeTabla = useCabeTabla();
  const toast = useToast();

  const gaseosas = tipo === 'gaseosas';
  const valor = (f: FilaStock) => escrito[f.clave] ?? (f.ingreso ? String(f.ingreso) : '');
  const ingreso = (f: FilaStock) => (cerrada ? f.ingreso : Number(valor(f)) || 0);
  const queda = (f: FilaStock) => f.queda - f.ingreso + ingreso(f);
  const cambios = cerrada ? [] : filas.filter((f) => ingreso(f) !== f.ingreso);
  const pendiente = cambios.length > 0;
  useEffect(() => onPendiente(pendiente), [pendiente, onPendiente]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await guardar({ fecha, ingresos: cambios.map((f) => ({ clave: f.clave, cantidad: ingreso(f) })) }).unwrap();
      setEscrito({});
      toast(gaseosas ? '✅ Gaseosas guardadas' : '✅ Masas guardadas');
    } catch (err) {
      toast(mensajeError(err), 'err');
    }
  };

  const casilla = (f: FilaStock) =>
    cerrada ? (
      f.ingreso
    ) : (
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={9999}
        step={1}
        placeholder="0"
        aria-label={`${f.nombre}: ${gaseosas ? 'ingresaron hoy' : 'preparadas hoy'}`}
        value={valor(f)}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setEscrito({ ...escrito, [f.clave]: e.target.value.replace(/\D/g, '') })}
        className={inputCorto}
      />
    );
  const resultado = (f: FilaStock) => {
    const { enteras, tajadas } = partes(queda(f));
    if (enteras >= 0) return <span key={queda(f)} className="salta inline-block font-extrabold text-base text-slate-900">{cantidad(queda(f))}</span>;
    return (
      <>
        <span className="font-bold text-red-600 whitespace-nowrap">Faltan {-enteras}</span>
        {tajadas > 0 && <span className="block text-xs text-slate-600">y {tajadas === 1 ? 'queda' : 'quedan'} {tajadasTxt(tajadas)}</span>}
      </>
    );
  };

  /** De todo lo que hubo hoy, cuánto queda. */
  const nivel = (f: FilaStock) => {
    const hubo = f.ayer + ingreso(f) + f.comprado;
    const p = hubo > 0 ? Math.max(0, Math.min(1, queda(f) / hubo)) : 0;
    return (
      <span aria-hidden="true" className="block h-2 rounded-full bg-slate-200 overflow-hidden mt-1.5">
        <span className={`block h-full rounded-full transition-[width,background-color] duration-300 ${p > 0.5 ? 'bg-albahaca' : p > 0.2 ? 'bg-sol-fuerte' : 'bg-red-500'}`} style={{ width: `${p * 100}%` }} />
      </span>
    );
  };

  const colIngreso = gaseosas ? 'Ingresaron hoy' : 'Preparadas hoy';
  const colFinal = cerrada ? 'Pasan a mañana' : 'Quedan';
  const faltan = filas.some((f) => queda(f) < 0);
  const promo = filas.find((f) => f.esPromo);
  const th = 'py-2 px-2 font-semibold text-right';
  const td = 'py-1.5 px-2 text-right text-slate-600';

  return (
    <section className={`${tarjeta} p-5 lg:col-span-2 ${gaseosas ? '' : 'pc:col-span-1'}`}>
      <h3 className="text-base font-extrabold text-slate-900">{gaseosas ? 'Control de gaseosas' : 'Control de masas'}</h3>
      {!cerrada && (
        <p className="text-sm text-slate-600 mt-0.5 mb-2">
          Escribe solo las {gaseosas ? 'que ingresaron' : 'preparadas'} hoy. Las que sobraron de ayer ya están sumadas.
        </p>
      )}

      {filas.length === 0 ? (
        <p className="text-sm text-slate-600 py-4">No hay gaseosas en la carta. El administrador puede agregarlas en Categorías y productos.</p>
      ) : (
        <form onSubmit={enviar}>
          {cabeTabla ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[13px] text-slate-600 border-b border-slate-200">
                  <th className="py-2 pr-2 font-semibold text-left">{gaseosas ? 'Gaseosa' : 'Tamaño'}</th>
                  <th className={th}>De ayer</th>
                  <th className={th}>{colIngreso}</th>
                  {gaseosas && <th className={th}>Compradas</th>}
                  <th className={th}>Vendidas</th>
                  {gaseosas && <th className={th}>Gratis</th>}
                  <th className={`${th} pr-0`}>{colFinal}</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.clave} className="border-b border-slate-100 last:border-0">
                    <td className="py-2 pr-3 font-bold text-slate-900 min-w-[7rem]">{f.nombre}{nivel(f)}</td>
                    <td className={td}>{cantidad(f.ayer)}</td>
                    <td className={td}>{casilla(f)}</td>
                    {gaseosas && <td className={td}>{f.comprado}</td>}
                    <td className={td}>
                      {cantidad(f.vendido)}
                      {detalle(f) && <span className="block text-xs text-slate-600">{detalle(f)}</span>}
                    </td>
                    {gaseosas && <td className={td}>{f.esPromo || f.promo ? f.promo : '—'}</td>}
                    <td className={`${td} pr-0`}>{resultado(f)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filas.map((f) => (
                <li key={f.clave} className="flex items-center gap-3 py-2.5">
                  <div className="flex-1 min-w-0">
                    <p className="font-extrabold text-slate-900 text-[15px]">{f.nombre}</p>
                    {nivel(f)}
                    <p className="text-[13px] text-slate-600 mt-0.5">
                      {[
                        `De ayer ${cantidad(f.ayer)}`,
                        cerrada && `${gaseosas ? 'ingresaron' : 'preparadas'} ${f.ingreso}`,
                        gaseosas && f.comprado > 0 && `compradas ${f.comprado}`,
                        `vendidas ${cantidad(f.vendido)}${detalle(f) ? ` (${detalle(f)})` : ''}`,
                        f.promo > 0 && `gratis ${f.promo}`,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </div>
                  {!cerrada && (
                    <div className="text-center">
                      <span className="block text-xs text-slate-600 mb-0.5">Hoy</span>
                      {casilla(f)}
                    </div>
                  )}
                  <div className="w-20 text-right">
                    <span className="block text-xs text-slate-600 leading-tight">{colFinal}</span>
                    <span className="text-base">{resultado(f)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {faltan && (
            <Aviso tono="rojo" icono={TriangleAlert} className="mt-3">
              {cerrada
                ? 'Se vendió más de lo registrado. Lo que falta no se descuenta al día siguiente.'
                : `Se vendió más de lo registrado. Revisa las cantidades de hoy${gaseosas ? ' o registra la compra' : ''}.`}
            </Aviso>
          )}
          {!gaseosas && !filas.some((f) => f.clave === 'personal') && (
            <p className="text-[13px] text-slate-600 mt-2">Cada pizza personal gasta 1 de las 8 tajadas de una masa grande. Cada extra grande gasta 1 masa grande.</p>
          )}
          {gaseosas && (
            <p className="text-[13px] text-slate-600 mt-2">
              {promo
                ? `Con cada pizza extra grande sale 1 ${promo.nombre} de regalo. Esa gaseosa no se vende sola.`
                : 'Ninguna gaseosa está marcada como promoción de la pizza extra grande. Se elige al editar el producto.'}
            </p>
          )}

          {!cerrada && (
            <div className="flex flex-col sm:flex-row gap-2 mt-3">
              <Boton type="submit" disabled={!pendiente || guardando}>
                {guardando ? 'Guardando...' : gaseosas ? 'Guardar gaseosas' : 'Guardar masas'}
              </Boton>
              {gaseosas && !comprando && (
                <Boton type="button" variante="secundario" onClick={() => setComprando(true)}>
                  <Plus size={18} /> Compré más gaseosas
                </Boton>
              )}
            </div>
          )}
        </form>
      )}
      {!cerrada && comprando && <Compra fecha={fecha} filas={filas} onListo={() => setComprando(false)} />}
    </section>
  );
}

/** Compra de emergencia: suma al stock y queda como gasto del día. */
function Compra({ fecha, filas, onListo }: { fecha: string; filas: FilaStock[]; onListo: () => void }) {
  const [crear, { isLoading }] = useCreateGastoMutation();
  const [clave, setClave] = useState((filas.find((f) => f.queda < 0) || filas.find((f) => f.esPromo) || filas[0]).clave);
  const [unidades, setUnidades] = useState('');
  const [monto, setMonto] = useState('');
  const toast = useToast();

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const n = Number(unidades);
    if (!Number.isInteger(n) || n < 1 || !(Number(monto) > 0)) return toast('Escribe cuántas compraste y cuánto pagaste', 'err');
    try {
      const insumo = filas.find((f) => f.clave === clave)!.nombre;
      await crear({ fecha, insumo, cantidad: `${n} ${n === 1 ? 'unidad' : 'unidades'}`, monto: Number(monto), productoId: clave, unidades: n }).unwrap();
      toast('✅ Compra registrada en Gastos');
      onListo();
    } catch (err) {
      toast(mensajeError(err), 'err');
    }
  };

  return (
    <form onSubmit={enviar} className="entra mt-4 bg-slate-100 rounded-2xl p-4">
      <h4 className="font-extrabold text-slate-900">Compra de gaseosas</h4>
      <p className="text-[13px] text-slate-600 mb-3">Se suma al stock y se anota sola en los gastos del día.</p>
      <div className="grid grid-cols-2 md:grid-cols-[2fr_1fr_1fr] gap-3">
        <label className="col-span-2 md:col-span-1">
          <span className={etiqueta}>Gaseosa</span>
          <select value={clave} onChange={(e) => setClave(e.target.value)} className={campo}>
            {filas.map((f) => (
              <option key={f.clave} value={f.clave}>
                {f.nombre}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={etiqueta}>Unidades</span>
          <input value={unidades} onChange={(e) => setUnidades(e.target.value)} type="number" inputMode="numeric" min={1} max={999} step={1} placeholder="0" className={campo} />
        </label>
        <label>
          <span className={etiqueta}>Total pagado</span>
          <input value={monto} onChange={(e) => setMonto(e.target.value)} type="number" inputMode="decimal" min={0} step="any" placeholder="0.00" className={campo} />
        </label>
      </div>
      <div className="flex gap-2 mt-3">
        <Boton type="submit" disabled={isLoading}>
          {isLoading ? 'Guardando...' : 'Registrar compra'}
        </Boton>
        <Boton type="button" variante="secundario" onClick={onListo}>
          Cancelar
        </Boton>
      </div>
    </form>
  );
}
