import { useMemo, useState, type FormEvent } from 'react';
import { useCreateGastoMutation, useDeleteGastoMutation, useGetConfigQuery, useGetGastosQuery } from '../services/api';
import { Plus, Trash2, Wallet } from 'lucide-react';
import { Boton, BotonIcono, Cargando, Monto, Titulo, Vacio, campo, etiqueta, tarjeta } from '../components/ui';
import { useCabeTabla } from '../utils/pantalla';
import { useConfirmar } from '../components/Confirmar';
import { fechaLima, mensajeError } from '../utils/formato';
import { useToast } from '../components/Toast';

export default function GastosPage() {
  const today = fechaLima();
  const [fecha, setFecha] = useState(today);
  const { data: gastos = [], isLoading } = useGetGastosQuery();
  const { data: sistemaCfg } = useGetConfigQuery('sistema');
  const [createGasto, { isLoading: guardando }] = useCreateGastoMutation();
  const [deleteGasto] = useDeleteGastoMutation();
  const toast = useToast();
  const confirmar = useConfirmar();

  const currency = sistemaCfg?.currency || 'S/';

  const [insumo, setInsumo] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [monto, setMonto] = useState('');
  const cabeTabla = useCabeTabla();

  const delDia = useMemo(() => gastos.filter((g) => g.fecha === fecha), [gastos, fecha]);
  const totalDia = delDia.reduce((s, g) => s + g.monto, 0);

  const agregar = async (e: FormEvent) => {
    e.preventDefault();
    if (!insumo.trim() || !monto || Number(monto) <= 0) {
      toast('Ingresa el insumo y un monto válido', 'err');
      return;
    }
    try {
      await createGasto({ fecha, insumo, cantidad, monto: Number(monto) }).unwrap();
      toast('✅ Gasto registrado');
      setInsumo('');
      setCantidad('');
      setMonto('');
    } catch (e: any) {
      toast('Error: ' + mensajeError(e), 'err');
    }
  };

  const eliminar = async (id: string) => {
    if (!(await confirmar('¿Eliminar este gasto?', { si: 'Eliminar', peligro: true }))) return;
    try {
      await deleteGasto(id).unwrap();
      toast('Gasto eliminado');
    } catch (e: any) {
      toast('Error: ' + mensajeError(e), 'err');
    }
  };

  if (isLoading) return <Cargando label="Cargando gastos..." />;

  const m = (n: number) => `${currency} ${n.toFixed(2)}`;
  const borrar = (id: string, nombre: string) => (
    <BotonIcono label={`Eliminar ${nombre}`} tono="rojo" onClick={() => eliminar(id)}>
      <Trash2 size={18} />
    </BotonIcono>
  );

  return (
    <div>
      <Titulo
        acciones={
          <input
            type="date"
            aria-label="Día"
            value={fecha}
            onChange={(e) => e.target.value && setFecha(e.target.value)}
            className={`${campo} sm:w-auto`}
          />
        }
      >
        Gastos y compras
      </Titulo>

      <div className="grid lg:grid-cols-[1fr_2.6fr] gap-3 mb-3">
      <div className={`${tarjeta} p-5 flex lg:block items-center justify-between gap-3`}>
        <p className="text-[15px] font-bold text-slate-600">Total del día</p>
        <div className="text-right lg:text-left">
          <Monto n={totalDia} moneda={currency} className="block text-[2rem] leading-none lg:mt-3 text-red-600" />
          <p className="text-sm text-slate-600 mt-1.5">{delDia.length} {delDia.length === 1 ? 'gasto' : 'gastos'}</p>
        </div>
      </div>
      <form onSubmit={agregar} className={`${tarjeta} p-5`}>
        <h3 className="text-base font-extrabold text-slate-900 mb-3">Registrar un gasto</h3>
        <div className="grid grid-cols-2 md:grid-cols-[2fr_1fr_1fr_auto] gap-3 md:items-end">
          <label className="col-span-2 md:col-span-1">
            <span className={etiqueta}>Insumo</span>
            <input value={insumo} onChange={(e) => setInsumo(e.target.value)} placeholder="Harina" className={campo} />
          </label>
          <label>
            <span className={etiqueta}>Cantidad</span>
            <input value={cantidad} onChange={(e) => setCantidad(e.target.value)} placeholder="2 sacos" className={campo} />
          </label>
          <label>
            <span className={etiqueta}>Monto ({currency})</span>
            <input value={monto} onChange={(e) => setMonto(e.target.value)} type="number" inputMode="decimal" min={0} step="any" placeholder="0.00" className={campo} />
          </label>
          <Boton type="submit" disabled={guardando} className="col-span-2 md:col-span-1">
            <Plus size={18} /> {guardando ? 'Guardando...' : 'Agregar gasto'}
          </Boton>
        </div>
      </form>
      </div>

      {delDia.length === 0 ? (
        <div className={tarjeta}>
          <Vacio icono={Wallet}>Sin gastos registrados este día</Vacio>
        </div>
      ) : cabeTabla ? (
        <div className={`${tarjeta} overflow-x-auto`}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-[13px] text-slate-600">
                <th className="px-4 py-3 font-bold">Hora</th>
                <th className="px-4 py-3 font-bold">Insumo</th>
                <th className="px-4 py-3 font-bold">Cantidad</th>
                <th className="px-4 py-3 font-bold">Registrado por</th>
                <th className="px-4 py-3 font-bold text-right">Monto</th>
                <th className="px-4 py-3 font-bold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {delDia.map((g) => (
                <tr key={g.id} className="entra border-b border-slate-100 last:border-0 hover:bg-realce">
                  <td className="px-4 py-2 text-slate-600">{g.hora}</td>
                  <td className="px-4 py-2 font-extrabold text-slate-900">{g.insumo}</td>
                  <td className="px-4 py-2 text-slate-600">{g.cantidad || '—'}</td>
                  <td className="px-4 py-2 text-slate-600">{g.registradoPor || '—'}</td>
                  <td className="px-4 py-2 text-right font-extrabold text-base text-red-600 whitespace-nowrap">{m(g.monto)}</td>
                  <td className="px-2 py-1 text-right">{borrar(g.id, g.insumo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className={`${tarjeta} divide-y divide-slate-100`}>
          {delDia.map((g) => (
            <li key={g.id} className="entra flex items-center gap-2 pl-4 pr-1 py-2.5">
              <div className="flex-1 min-w-0">
                <p className="font-extrabold text-slate-900 text-[15px] break-words">{g.insumo}</p>
                <p className="text-[13px] text-slate-600 mt-0.5">{[g.cantidad, g.hora, g.registradoPor].filter(Boolean).join(', ')}</p>
              </div>
              <span className="font-extrabold text-red-600 whitespace-nowrap">{m(g.monto)}</span>
              {borrar(g.id, g.insumo)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
