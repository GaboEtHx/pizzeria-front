import { useNavigate } from 'react-router-dom';
import { Check, ClipboardList, HandPlatter, Pencil, Plus, Send, Trash2, Undo2, WifiOff } from 'lucide-react';
import { useAppSelector } from '../../app/hooks';
import { ItemsPedido } from '../../components/PedidosCaja';
import { useConfirmar } from '../../components/Confirmar';
import { useToast } from '../../components/Toast';
import { Aviso, Boton, Cargando, Monto, Titulo, Vacio, tarjeta } from '../../components/ui';
import { useAccionPedidoMutation, useGetConfigQuery, useGetMisPedidosQuery } from '../../services/api';
import type { EstadoPedido, Pedido } from '../../types';
import { cargarEnVenta, leerBorrador } from '../../utils/borrador';
import { fechaHora, fechaLima, horaLima, mensajeError } from '../../utils/formato';

/** El camino de cada pedido, en orden. */
const PASOS: { id: EstadoPedido; texto: string; icono: typeof Send }[] = [
  { id: 'tomado', texto: 'Pedido tomado', icono: ClipboardList },
  { id: 'enviado', texto: 'Enviado a caja', icono: Send },
  { id: 'en_caja', texto: 'Pedido en caja', icono: Check },
];

export default function MisPedidosPage() {
  const { data: pedidos = [], isLoading, isError, refetch } = useGetMisPedidosQuery(undefined, { pollingInterval: 5000 });
  const navigate = useNavigate();

  if (isLoading) return <Cargando label="Cargando pedidos..." />;
  const cuantos = (e: EstadoPedido) => pedidos.filter((p) => p.estado === e).length;

  return (
    <div className="max-w-5xl mx-auto">
      <Titulo
        detalle={`${cuantos('tomado')} por enviar, ${cuantos('enviado')} esperando en caja, ${cuantos('en_caja')} aceptados hoy`}
        acciones={
          <Boton onClick={() => navigate('/nueva-venta')} className="flex-1 min-h-12 !text-base">
            <Plus size={20} /> Tomar pedido
          </Boton>
        }
      >
        Mis pedidos
      </Titulo>
      {isError && (
        <Aviso tono="rojo" icono={WifiOff} className="font-semibold mb-3">
          Sin conexión: los estados pueden estar desactualizados.{' '}
          <button onClick={refetch} className="min-h-9 underline">
            Reintentar
          </button>
        </Aviso>
      )}
      {pedidos.length === 0 ? (
        <div className={tarjeta}>
          <Vacio icono={HandPlatter}>Todavía no tomaste pedidos hoy</Vacio>
        </div>
      ) : (
        <ul className="grid md:grid-cols-2 gap-3 items-start">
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
  const confirmar = useConfirmar();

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
    if (actual.items?.length && actual.pedido?.id !== p.id && !(await confirmar('Tienes un pedido sin guardar. ¿Reemplazarlo por este?', { si: 'Reemplazar' }))) return;
    // Mientras se corrige sale de caja, para que no acepten una versión vieja
    if (p.estado === 'enviado' && !(await hacer('recuperar'))) return;
    cargarEnVenta(username, p, p.datos);
    navigate('/nueva-venta');
  };

  return (
    <li className={`${tarjeta} p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-titular text-xl leading-tight text-slate-900">{p.mesa || p.datos.clienteNombre || 'Sin mesa'}</p>
          <p className="text-[13px] text-slate-600 mt-0.5">{fechaLima(p.createdAt) === fechaLima() ? horaLima(p.createdAt) : fechaHora(p.createdAt)}</p>
        </div>
        <Monto n={p.total} moneda={sistema?.currency || 'S/'} className="text-2xl text-slate-900" />
      </div>
      <Camino estado={p.estado} />
      {p.motivoDevolucion && (
        <Aviso tono="rojo" icono={Undo2} className="mt-3">
          <strong>Caja lo devolvió:</strong> {p.motivoDevolucion}
        </Aviso>
      )}
      <ItemsPedido pedido={p} />
      {p.datos.delivery && <p className="text-[13px] font-semibold text-slate-600">{p.datos.costoDelivery == null ? 'Falta el costo del delivery' : `Incluye ${p.datos.costoDelivery.toFixed(2)} de delivery`}</p>}
      {p.estado === 'tomado' && (
        <div className="grid grid-cols-2 gap-2 mt-3">
          <Boton variante="cobrar" disabled={isLoading} onClick={() => hacer('enviar', 'Pedido enviado a caja')} className="ancho col-span-2 min-h-12 !text-base">
            <Send size={19} /> Enviar a caja
          </Boton>
          <Boton variante="secundario" disabled={isLoading} onClick={editar}>
            <Pencil size={17} /> Editar
          </Boton>
          <Boton variante="peligro" disabled={isLoading} onClick={async () => (await confirmar('¿Cancelar este pedido?', { si: 'Cancelar pedido', peligro: true })) && hacer('cancelar', 'Pedido cancelado')}>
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

/** Tomado, enviado y en caja: la línea avanza cuando caja lo acepta. */
function Camino({ estado }: { estado: EstadoPedido }) {
  const va = PASOS.findIndex((x) => x.id === estado);
  return (
    <ol aria-label={`Estado: ${PASOS[va].texto}`} className="grid grid-cols-3 mt-4">
      {PASOS.map((x, i) => {
        const hecho = i <= va;
        const color = estado === 'en_caja' ? 'bg-albahaca text-white' : 'bg-sol text-sobre-sol';
        return (
          <li key={x.id} aria-current={i === va ? 'step' : undefined} className="relative flex flex-col items-center gap-1 text-center">
            {i > 0 && (
              <span aria-hidden="true" className="absolute top-4 -translate-y-1/2 right-1/2 w-full h-1.5 bg-slate-200">
                {hecho && <span className={`crece block h-full ${color}`} />}
              </span>
            )}
            <span key={String(hecho)} className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center ${hecho ? `salta ${color}` : 'bg-slate-200 text-slate-500'}`}>
              <x.icono size={17} strokeWidth={2.6} />
            </span>
            <span className={`text-[13px] leading-tight ${i === va ? 'font-extrabold text-slate-900' : 'font-medium text-slate-600'}`}>{x.texto}</span>
          </li>
        );
      })}
    </ol>
  );
}
