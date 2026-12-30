import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellRing, Bike, Check, ClipboardPen, Undo2, WifiOff } from 'lucide-react';
import { useAppSelector } from '../app/hooks';
import { useAceptarPedidoMutation, useDevolverPedidoMutation, useGetConfigQuery, useGetPedidosPendientesQuery } from '../services/api';
import type { Pedido, Venta } from '../types';
import { cargarEnVenta, leerBorrador } from '../utils/borrador';
import { claveItem, paraEnviar, porciones } from '../utils/sabores';
import { METODOS, fechaLima, horaLima, mensajeError, nombreComprobante, nombreMetodo, redondear } from '../utils/formato';
import { pitido, prepararSonido } from '../utils/sonido';
import { Aviso, Boton, ElegirMetodo, Monto, Origen, TituloVentana, Vacio, VerMapa, campo, etiqueta } from './ui';
import { useConfirmar } from './Confirmar';
import { Modal } from './Modal';
import { useToast } from './Toast';
import { VentaDetalle } from './VentaDetalle';

const deWsp = (p: Pedido) => p.origen === 'whatsapp';

/** Campana de la cabecera: avisa al cajero de los pedidos de los mozos y de WhatsApp, y permite aceptarlos. */
export function PedidosCaja() {
  const { data: pedidos = [], isSuccess, isError } = useGetPedidosPendientesQuery(undefined, { pollingInterval: 4000 });
  const [abierto, setAbierto] = useState(false);
  const [ventaLista, setVentaLista] = useState<Venta | null>(null);
  const navigate = useNavigate();
  const vistos = useRef<Set<string> | null>(null);
  const toast = useToast();

  useEffect(prepararSonido, []);
  useEffect(() => {
    if (!isSuccess) return;
    // enviadoAt distingue un pedido devuelto que vuelve a llegar
    const claves = pedidos.map((p) => p.id + p.enviadoAt);
    const nuevos = pedidos.filter((_, i) => !vistos.current?.has(claves[i]));
    vistos.current = new Set(claves);
    if (!nuevos.length) return;
    pitido();
    toast(nuevos.length === 1 ? `Nuevo pedido de ${deWsp(nuevos[0]) ? 'WhatsApp' : nuevos[0].mozo}${nuevos[0].mesa ? `, ${nuevos[0].mesa}` : ''}` : `${nuevos.length} pedidos esperan en caja`);
  }, [pedidos, isSuccess, toast]);

  // Se ve en la pestaña del navegador aunque el cajero esté en otra
  const n = pedidos.length;
  useEffect(() => {
    const titulo = document.title.replace(/^\(\d+\) /, '');
    document.title = n ? `(${n}) ${titulo}` : titulo;
    return () => {
      document.title = titulo;
    };
  }, [n]);

  return (
    <>
      <button
        onClick={() => setAbierto(true)}
        aria-label={`Pedidos: ${n} por aceptar`}
        className={`campana ${n ? 'hay' : ''} relative min-h-11 px-3 rounded-xl inline-flex items-center gap-2 text-sm font-bold shrink-0 pc:w-full pc:flex-col pc:gap-0.5 pc:px-1 pc:py-2 pc:text-[12px]`}
      >
        {n ? <BellRing size={22} /> : <Bell size={22} />}
        <span className="hidden sm:inline">Pedidos</span>
        {n > 0 && <span key={n} className="salta min-w-6 h-6 px-1.5 rounded-full bg-red-600 text-white text-[13px] font-extrabold inline-flex items-center justify-center pc:absolute pc:top-1 pc:right-2">{n}</span>}
      </button>
      <Modal open={abierto} onClose={() => setAbierto(false)} wide>
        <TituloVentana onClose={() => setAbierto(false)} detalle={n === 0 ? 'Ninguno por ahora' : `${n} en espera, el más antiguo primero`}>
          Pedidos por aceptar
        </TituloVentana>
        {isError && <Aviso tono="rojo" icono={WifiOff} className="mb-3 font-semibold">Sin conexión: esta lista puede estar desactualizada.</Aviso>}
        {n === 0 ? (
          <Vacio icono={Bell}>Aquí llegan los pedidos de los mozos y los de WhatsApp.</Vacio>
        ) : (
          <ul className="space-y-3">
            {pedidos.map((p) => (
              <TarjetaPedido key={p.id + p.enviadoAt} pedido={p} onCerrar={() => setAbierto(false)} onAceptado={setVentaLista} />
            ))}
          </ul>
        )}
      </Modal>
      {/* La misma pantalla que al vender en caja, para imprimir la boleta al momento */}
      <VentaDetalle
        venta={ventaLista}
        onClose={() => setVentaLista(null)}
        recienCreada
        siguiente={{
          texto: n ? `Ver ${n === 1 ? 'el pedido pendiente' : `los ${n} pedidos pendientes`}` : 'Nueva venta',
          ir: () => {
            setVentaLista(null);
            if (n) setAbierto(true);
            else navigate('/nueva-venta');
          },
        }}
      />
    </>
  );
}

function TarjetaPedido({ pedido: p, onCerrar, onAceptado }: { pedido: Pedido; onCerrar: () => void; onAceptado: (v: Venta) => void }) {
  const { data: sistema } = useGetConfigQuery('sistema');
  const { username } = useAppSelector((s) => s.auth);
  const [aceptar, { isLoading: aceptando }] = useAceptarPedidoMutation();
  const [devolver, { isLoading: devolviendo }] = useDevolverPedidoMutation();
  const [metodo, setMetodo] = useState(p.datos.metodoPago);
  const [costoTxt, setCostoTxt] = useState(p.datos.costoDelivery == null ? '' : String(p.datos.costoDelivery));
  const [motivo, setMotivo] = useState<string | null>(null);
  const navigate = useNavigate();
  const toast = useToast();
  const confirmar = useConfirmar();
  const ocupado = aceptando || devolviendo;
  const d = { ...p.datos, costoDelivery: p.datos.delivery && costoTxt.trim() ? redondear(Number(costoTxt) || 0) : undefined };
  const total = redondear(p.items.reduce((s, i) => s + i.precio * i.cantidad, d.costoDelivery || 0));

  const registrar = async () => {
    if (d.delivery && d.costoDelivery === undefined) return toast('Ingresa el costo del delivery (0 si es gratis)', 'err');
    try {
      const r = await aceptar({
        id: p.id,
        data: {
          ...d,
          metodoPago: metodo,
          pagos: metodo === 'mixto' ? d.pagos || undefined : undefined,
          items: paraEnviar(p.items),
          total,
          mesa: p.mesa || '',
        },
      }).unwrap();
      onCerrar();
      onAceptado(r.venta);
    } catch (e) {
      toast(mensajeError(e), 'err');
    }
  };

  const revisar = async () => {
    const actual = leerBorrador(username);
    if (actual.items?.length && !(await confirmar('En Vender hay un pedido sin cobrar. ¿Reemplazarlo por este?', { si: 'Reemplazar' }))) return;
    cargarEnVenta(username, p, { ...d, metodoPago: metodo });
    navigate('/nueva-venta');
    onCerrar();
  };

  const mandarDeVuelta = async () => {
    if ((motivo || '').trim().length < 3) return toast('Escribe el motivo', 'err');
    try {
      await devolver({ id: p.id, motivo: motivo!.trim() }).unwrap();
      toast(deWsp(p) ? `Pedido rechazado. Se le avisa a ${p.mozo} por Telegram` : `Pedido devuelto a ${p.mozo}`);
    } catch (e) {
      toast(mensajeError(e), 'err');
    }
  };

  return (
    <li className="entra rounded-2xl border-2 border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-titular text-xl leading-tight text-slate-900">{(deWsp(p) && d.clienteNombre) || p.mesa || 'Sin mesa'}</p>
          {deWsp(p) && p.mesa && <p className="text-sm font-semibold text-slate-700">{p.mesa}</p>}
          <p className="text-[13px] text-slate-600 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <Origen venta={p} /> {p.mozo}, {horaLima(p.enviadoAt || p.createdAt)} <Espera desde={p.enviadoAt || p.createdAt} />
          </p>
        </div>
        <Monto n={total} moneda={sistema?.currency || 'S/'} className="text-2xl text-slate-900" />
      </div>
      <ItemsPedido pedido={p} />
      <p className="text-[13px] text-slate-600">
        {nombreComprobante(d.tipoComprobante)}
        {d.clienteNombre && `, ${d.clienteNombre}`}
        {d.clienteDocumento && ` (${d.clienteDocumento})`}
      </p>
      {motivo === null ? (
        <>
          {d.delivery && (
            <label className="flex items-center gap-3 mt-3">
              <span className="text-sm font-bold text-slate-700 shrink-0">Costo del delivery</span>
              <input value={costoTxt} onChange={(e) => setCostoTxt(e.target.value)} type="number" inputMode="decimal" min="0" max="500" step="0.5" placeholder="0.00" className={campo} />
            </label>
          )}
          <div className="mt-3">
            <span className={etiqueta}>Pago</span>
            <ElegirMetodo label="Pago" ids={Object.keys(METODOS).filter((id) => id !== 'mixto' || d.metodoPago === 'mixto')} valor={metodo} onChange={setMetodo} />
            {metodo === 'mixto' && <p className="text-[13px] font-semibold text-slate-700 mt-1.5">{(d.pagos || []).map((x) => `${nombreMetodo(x.metodo)} ${x.monto.toFixed(2)}`).join(' + ')}</p>}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_2fr] gap-2 mt-3">
            <Boton variante="secundario" disabled={ocupado} onClick={() => setMotivo('')}>
              <Undo2 size={17} /> {deWsp(p) ? 'Rechazar' : 'Devolver'}
            </Boton>
            <Boton variante="secundario" disabled={ocupado} onClick={revisar}>
              <ClipboardPen size={17} /> Editar
            </Boton>
            <Boton variante="cobrar" disabled={ocupado} onClick={registrar} className="ancho col-span-2 sm:col-span-1 max-sm:order-first min-h-12 !text-base">
              <Check size={20} strokeWidth={3} /> {aceptando ? 'Registrando...' : 'Aceptar pedido'}
            </Boton>
          </div>
        </>
      ) : (
        <div className="entra mt-3">
          <label className="block">
            <span className={etiqueta}>{deWsp(p) ? '¿Por qué se rechaza?' : '¿Qué debe corregir el mozo?'}</span>
            <input autoFocus value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={200} placeholder="Ej.: falta el tamaño de la pizza" className={campo} />
          </label>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <Boton variante="secundario" disabled={ocupado} onClick={() => setMotivo(null)}>
              Volver
            </Boton>
            <Boton disabled={ocupado} onClick={mandarDeVuelta}>
              {deWsp(p) ? 'Rechazar pedido' : 'Devolver al mozo'}
            </Boton>
          </div>
        </div>
      )}
    </li>
  );
}

/** Cuánto lleva esperando. Cambia de color para que no se quede olvidado. */
function Espera({ desde }: { desde: string }) {
  const min = Math.floor((Date.now() - new Date(desde).getTime()) / 60_000);
  if (min < 1 || fechaLima(desde) !== fechaLima()) return null;
  return <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${min >= 10 ? 'bg-red-50 text-red-700' : min >= 5 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'}`}>espera {min} min</span>;
}

export function ItemsPedido({ pedido: p }: { pedido: Pedido }) {
  return (
    <>
      <ul className="my-3 px-3.5 pt-3 pb-5 bg-slate-100 rounded-t-xl corte-abajo text-[15px] font-semibold text-slate-800 space-y-1.5">
        {p.items.map((it) => (
          <li key={claveItem(it)} className="flex gap-2">
            <span className="font-extrabold text-slate-900 w-8 shrink-0">{it.cantidad}×</span>
            <span className="flex-1 min-w-0">
              {it.producto}
              {!!it.sabores?.length && <span className="block text-[13px] text-slate-600">{porciones(it.sabores).join(', ')}</span>}
            </span>
            <span className="text-slate-600">{(it.precio * it.cantidad).toFixed(2)}</span>
          </li>
        ))}
      </ul>
      {p.datos.delivery && (
        <p className="text-[13px] text-slate-600 flex items-start gap-1.5 mb-1">
          <Bike size={15} className="mt-0.5 shrink-0" />
          <span>
            {p.datos.deliveryDireccion}
            {p.datos.deliveryContacto && `, ${p.datos.deliveryContacto}`} <VerMapa enlace={p.datos.deliveryReferencia} />
          </span>
        </p>
      )}
    </>
  );
}
