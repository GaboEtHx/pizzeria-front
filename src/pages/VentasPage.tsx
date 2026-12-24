import { useMemo, useState } from 'react';
import { useDeleteVentaMutation, useGetConfigQuery, useGetVentasQuery } from '../services/api';
import { useAppSelector } from '../app/hooks';
import { Bike, ChevronRight, Eye, Search, Trash2 } from 'lucide-react';
import { Boton, BotonIcono, Opciones, Titulo, Vacio, campo, tarjeta } from '../components/ui';
import { useCabeTabla } from '../utils/pantalla';
import { Spinner } from '../components/Modal';
import { VentaDetalle } from '../components/VentaDetalle';
import { fechaHora, fechaLima, mensajeError, nombreMetodo } from '../utils/formato';
import type { Venta } from '../types';
import { useToast } from '../components/Toast';

type Filtro = 'hoy' | 'semana' | 'mes' | 'todo';

const POR_PAGINA = 50;

function dentroDeFiltro(fechaISO: string, filtro: Filtro) {
  const fecha = new Date(fechaISO);
  const ahora = new Date();
  if (filtro === 'todo') return true;
  if (filtro === 'hoy') return fechaLima(fecha) === fechaLima(ahora);
  const diffDias = (ahora.getTime() - fecha.getTime()) / 86400000;
  if (filtro === 'semana') return diffDias <= 7;
  if (filtro === 'mes') return diffDias <= 31;
  return true;
}

export default function VentasPage() {
  const { data: ventas = [], isLoading } = useGetVentasQuery();
  const { data: sistemaCfg } = useGetConfigQuery('sistema');
  const [deleteVenta] = useDeleteVentaMutation();
  const { role } = useAppSelector((s) => s.auth);
  const toast = useToast();

  const [filtro, setFiltro] = useState<Filtro>('hoy');
  const [detalle, setDetalle] = useState<Venta | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [limite, setLimite] = useState(POR_PAGINA);
  const cabeTabla = useCabeTabla();

  const currency = sistemaCfg?.currency || 'S/';
  const puedeEliminar = role === 'admin' || role === 'jefe';

  const filtradas = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return [...ventas]
      .filter((v) => dentroDeFiltro(v.createdAt, filtro))
      .filter(
        (v) =>
          !q ||
          v.numeroComprobante.toLowerCase().includes(q) ||
          (v.clienteNombre || '').toLowerCase().includes(q) ||
          (v.cajero || '').toLowerCase().includes(q),
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [ventas, filtro, busqueda]);

  const totalFiltrado = filtradas.reduce((s, v) => s + v.total, 0);

  const onDelete = async (id: string, numero: string) => {
    if (!confirm(`¿Eliminar la venta ${numero}? Esta acción no se puede deshacer.`)) return;
    try {
      await deleteVenta(id).unwrap();
      toast('Venta eliminada');
    } catch (e: any) {
      toast('Error: ' + mensajeError(e), 'err');
    }
  };

  if (isLoading) return <Spinner label="Cargando ventas..." />;

  const visibles = filtradas.slice(0, limite);
  const m = (n: number) => `${currency} ${n.toFixed(2)}`;
  const etiquetaDelivery = (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
      <Bike size={13} /> Delivery
    </span>
  );

  return (
    <div>
      <Titulo
        detalle={
          <>
            {filtradas.length} {filtradas.length === 1 ? 'venta' : 'ventas'}, <span className="font-bold text-slate-800">{m(totalFiltrado)}</span> en total
          </>
        }
        acciones={
          <div className="w-full sm:w-auto">
            <Opciones
              label="Periodo"
              llenar
              valor={filtro}
              onChange={(f) => {
                setFiltro(f);
                setLimite(POR_PAGINA);
              }}
              opciones={[
                { id: 'hoy', texto: 'Hoy' },
                { id: 'semana', texto: '7 días' },
                { id: 'mes', texto: '30 días' },
                { id: 'todo', texto: 'Todo' },
              ]}
            />
          </div>
        }
      >
        Ventas
      </Titulo>

      <div className="relative mb-4">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          type="search"
          aria-label="Buscar ventas"
          placeholder="Comprobante, cliente o cajero"
          className={`${campo} pl-10`}
        />
      </div>

      {filtradas.length === 0 ? (
        <div className={tarjeta}>
          <Vacio>{busqueda ? 'Ninguna venta coincide con la búsqueda' : 'Sin ventas en este periodo'}</Vacio>
        </div>
      ) : cabeTabla ? (
        <div className={`${tarjeta} overflow-x-auto`}>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs text-slate-600">
                <th className="px-4 py-3 font-semibold">Comprobante</th>
                <th className="px-4 py-3 font-semibold">Fecha</th>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold">Pago</th>
                <th className="px-4 py-3 font-semibold hidden lg:table-cell">Cajero</th>
                <th className="px-4 py-3 font-semibold text-right">Total</th>
                <th className="px-4 py-3 font-semibold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((v) => (
                <tr key={v.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-2 font-semibold text-slate-800 whitespace-nowrap">
                    {v.numeroComprobante}
                    {v.delivery && <span className="block mt-0.5">{etiquetaDelivery}</span>}
                  </td>
                  <td className="px-4 py-2 text-slate-600 whitespace-nowrap">{fechaHora(v.createdAt)}</td>
                  <td className="px-4 py-2 text-slate-700">{v.clienteNombre || '—'}</td>
                  <td className="px-4 py-2 text-slate-600">{nombreMetodo(v.metodoPago)}</td>
                  <td className="px-4 py-2 text-slate-600 hidden lg:table-cell">{v.cajero || '—'}</td>
                  <td className="px-4 py-2 text-right font-bold text-slate-900 whitespace-nowrap">{m(v.total)}</td>
                  <td className="px-2 py-1 text-right whitespace-nowrap">
                    <BotonIcono label={`Ver ${v.numeroComprobante}`} tono="azul" onClick={() => setDetalle(v)}>
                      <Eye size={18} />
                    </BotonIcono>
                    {puedeEliminar && (
                      <BotonIcono label={`Eliminar ${v.numeroComprobante}`} tono="rojo" onClick={() => onDelete(v.id, v.numeroComprobante)}>
                        <Trash2 size={18} />
                      </BotonIcono>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className={`${tarjeta} divide-y divide-slate-100 overflow-hidden`}>
          {visibles.map((v) => (
            <li key={v.id} className="flex items-center">
              <button onClick={() => setDetalle(v)} aria-label={`Ver ${v.numeroComprobante}`} className="flex-1 min-w-0 text-left pl-4 pr-2 py-3 active:bg-slate-50 flex items-center gap-2">
                <span className="flex-1 min-w-0">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-bold text-slate-800 text-sm truncate">{v.clienteNombre || 'Cliente sin nombre'}</span>
                    <span className="font-extrabold text-slate-900 whitespace-nowrap">{m(v.total)}</span>
                  </span>
                  <span className="flex items-baseline justify-between gap-3 text-[13px] text-slate-500 mt-0.5">
                    <span className="truncate">{v.numeroComprobante}</span>
                    <span className="whitespace-nowrap">{nombreMetodo(v.metodoPago)}</span>
                  </span>
                  <span className="flex items-center justify-between gap-3 text-[13px] text-slate-500 mt-0.5">
                    <span className="truncate">
                      {fechaHora(v.createdAt)}
                      {v.cajero && `, ${v.cajero}`}
                    </span>
                    {v.delivery && etiquetaDelivery}
                  </span>
                </span>
                {!puedeEliminar && <ChevronRight size={18} className="text-slate-400 shrink-0" />}
              </button>
              {puedeEliminar && (
                <BotonIcono label={`Eliminar ${v.numeroComprobante}`} tono="rojo" className="mr-1" onClick={() => onDelete(v.id, v.numeroComprobante)}>
                  <Trash2 size={18} />
                </BotonIcono>
              )}
            </li>
          ))}
        </ul>
      )}
      {filtradas.length > limite && (
        <Boton variante="secundario" className="w-full mt-3" onClick={() => setLimite(limite + POR_PAGINA)}>
          Mostrar más ({filtradas.length - limite} restantes)
        </Boton>
      )}
      <VentaDetalle venta={detalle} onClose={() => setDetalle(null)} />
    </div>
  );
}
