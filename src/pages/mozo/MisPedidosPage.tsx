import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ClipboardList, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { useAppSelector } from '../../app/hooks';
import { ItemsPedido } from '../../components/PedidosCaja';
import { Spinner } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { Boton, Titulo, Vacio, tarjeta } from '../../components/ui';
import { useAccionPedidoMutation, useGetConfigQuery, useGetMisPedidosQuery } from '../../services/api';
import type { EstadoPedido, Pedido } from '../../types';
import { cargarEnVenta, leerBorrador } from '../../utils/borrador';
import { fechaHora, fechaLima, horaLima, mensajeError } from '../../utils/formato';

const ESTADO: Record<EstadoPedido, { texto: string; clase: string; icono: typeof Send }> = {
  tomado: { texto: 'Pedido tomado', clase: 'bg-slate-100 text-slate-700', icono: ClipboardList },
  enviado: { texto: 'Enviado a caja', clase: 'bg-amber-100 text-amber-800', icono: Send },
  en_caja: { texto: 'Pedido en caja', clase: 'bg-emerald-50 text-emerald-800', icono: CheckCircle2 },
};

export default function MisPedidosPage() {
  const { data: pedidos = [], isLoading, isError, refetch } = useGetMisPedidosQuery(undefined, { pollingInterval: 5000 });
  const navigate = useNavigate();

  if (isLoading) return <Spinner label="Cargando pedidos..." />;
  const cuantos = (e: EstadoPedido) => pedidos.filter((p) => p.estado === e).length;

  return (
    <div className="max-w-3xl mx-auto">
      <Titulo
        detalle={`${cuantos('tomado')} por enviar, ${cuantos('enviado')} esperando en caja, ${cuantos('en_caja')} aceptados hoy`}
        acciones={
          <Boton onClick={() => navigate('/nueva-venta')} className="flex-1">
            <Plus size={18} /> Tomar pedido
          </Boton>
        }
      >
        Mis pedidos
      </Titulo>
      {isError && (
        <div className="bg-red-50 text-red-800 rounded-xl px-4 py-2 text-sm font-semibold mb-3 flex items-center justify-between gap-3">
          Sin conexión: los estados pueden estar desactualizados.
          <button onClick={refetch} className="min-h-11 underline shrink-0">
            Reintentar
          </button>
        </div>
      )}
      {pedidos.length === 0 ? (
        <div className={tarjeta}>
          <Vacio>Todavía no tomaste pedidos hoy</Vacio>
        </div>
      ) : (
        <ul className="space-y-3">
          {pedidos.map((p) => (
            <Fila key={p.id} pedido={p} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Fila({ pedido: p }: { pedido: Pedido }) {
  const { data: sistema } = useGetConfigQuery('sistema');
  const { username } = useAppSelector((s) => s.auth);
  const [accion, { isLoading }] = useAccionPedidoMutation();
  const navigate = useNavigate();
  const toast = useToast();
  const e = ESTADO[p.estado];

  const hacer = async (que: 'enviar' | 'recuperar' | 'cancelar', aviso?: string) => {
    try {
      await accion({ id: p.id, accion: que }).unwrap();
      if (aviso) toast(aviso);
      return true;
    } catch (err) {
      toast(mensajeError(err), 'err');
      return false;
    }
  };

  const editar = async () => {
    const actual = leerBorrador(username);
    if (actual.items?.length && actual.pedido?.id !== p.id && !confirm('Tienes un pedido sin guardar. ¿Reemplazarlo por este?')) return;
    // Mientras se corrige sale de caja, para que no acepten una versión vieja
    if (p.estado === 'enviado' && !(await hacer('recuperar'))) return;
    cargarEnVenta(username, p, p.datos);
    navigate('/nueva-venta');
  };

  return (
    <li className={`${tarjeta} p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-extrabold text-slate-900">{p.mesa || p.datos.clienteNombre || 'Sin mesa'}</p>
          <p className="text-[13px] text-slate-500">{fechaLima(p.createdAt) === fechaLima() ? horaLima(p.createdAt) : fechaHora(p.createdAt)}</p>
        </div>
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[13px] font-bold shrink-0 ${e.clase}`}>
          <e.icono size={15} /> {e.texto}
        </span>
      </div>
      {p.motivoDevolucion && (
        <p className="bg-red-50 text-red-800 rounded-xl px-3 py-2 text-sm mt-3">
          <strong>Caja lo devolvió:</strong> {p.motivoDevolucion}
        </p>
      )}
      <ItemsPedido pedido={p} />
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-semibold text-slate-600">
          Total
          {p.datos.delivery && <span className="block text-xs font-normal text-slate-500">{p.datos.costoDelivery == null ? 'Falta el costo del delivery' : `Incluye ${p.datos.costoDelivery.toFixed(2)} de delivery`}</span>}
        </span>
        <span className="text-lg font-extrabold text-slate-900">
          {sistema?.currency || 'S/'} {p.total.toFixed(2)}
        </span>
      </div>
      {p.estado === 'tomado' && (
        <div className="grid grid-cols-2 gap-2 mt-3">
          <Boton variante="cobrar" disabled={isLoading} onClick={() => hacer('enviar', 'Pedido enviado a caja')} className="col-span-2">
            <Send size={17} /> Enviar a caja
          </Boton>
          <Boton variante="secundario" disabled={isLoading} onClick={editar}>
            <Pencil size={17} /> Editar
          </Boton>
          <Boton variante="peligro" disabled={isLoading} onClick={() => confirm('¿Cancelar este pedido?') && hacer('cancelar', 'Pedido cancelado')}>
            <Trash2 size={17} /> Cancelar
          </Boton>
        </div>
      )}
      {p.estado === 'enviado' && (
        <Boton variante="secundario" disabled={isLoading} onClick={editar} className="w-full mt-3">
          <Pencil size={17} /> Corregir pedido
        </Boton>
      )}
    </li>
  );
}
