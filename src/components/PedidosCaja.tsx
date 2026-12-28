import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Bike, Check, ClipboardPen, Undo2, X } from 'lucide-react';
import { useAppSelector } from '../app/hooks';
import { useAceptarPedidoMutation, useDevolverPedidoMutation, useGetConfigQuery, useGetPedidosPendientesQuery } from '../services/api';
import type { Pedido, Venta } from '../types';
import { cargarEnVenta, leerBorrador } from '../utils/borrador';
import { claveItem, paraEnviar, porciones } from '../utils/sabores';
import { METODOS, horaLima, mensajeError, nombreComprobante, nombreMetodo, redondear } from '../utils/formato';
import { pitido, prepararSonido } from '../utils/sonido';
import { Boton, BotonIcono, Origen, Vacio, VerMapa, campo, etiqueta, tarjeta } from './ui';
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
        className={`relative min-h-11 px-3 rounded-xl inline-flex items-center gap-2 text-[13px] font-bold shrink-0 transition-colors ${
          n ? 'bg-amber-100 text-amber-800' : 'text-slate-600 hover:bg-slate-100'
        }`}
      >
        <Bell size={19} />
        <span className="hidden sm:inline">Pedidos</span>
        {n > 0 && <span className="min-w-6 h-6 px-1.5 rounded-full bg-red-600 text-white text-xs font-extrabold inline-flex items-center justify-center">{n}</span>}
      </button>
      <Modal open={abierto} onClose={() => setAbierto(false)} wide>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-xl font-extrabold text-slate-900">Pedidos por aceptar</h3>
            <p className="text-sm text-slate-500">{n === 0 ? 'Ninguno por ahora' : `${n} en espera, el más antiguo primero`}</p>
          </div>
          <BotonIcono label="Cerrar" onClick={() => setAbierto(false)} className="-mr-2 -mt-1">
            <X size={20} />
          </BotonIcono>
        </div>
        {isError && <p className="bg-red-50 text-red-800 rounded-xl px-3 py-2.5 text-sm font-semibold mb-3">Sin conexión: esta lista puede estar desactualizada.</p>}
        {n === 0 ? (
          <Vacio>Aquí llegan los pedidos de los mozos y los de WhatsApp.</Vacio>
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
  const m = (n: number) => `${sistema?.currency || 'S/'} ${n.toFixed(2)}`;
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

  const revisar = () => {
    const actual = leerBorrador(username);
    if (actual.items?.length && !confirm('En Vender hay un pedido sin cobrar. ¿Reemplazarlo por este?')) return;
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
    <li className={`${tarjeta} p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-extrabold text-slate-900">{(deWsp(p) && d.clienteNombre) || p.mesa || 'Sin mesa'}</p>
          {deWsp(p) && p.mesa && <p className="text-sm font-semibold text-slate-700">{p.mesa}</p>}
          <p className="text-[13px] text-slate-500">
            <Origen venta={p} /> {p.mozo}, {horaLima(p.enviadoAt || p.createdAt)}
          </p>
        </div>
        <span className="text-xl font-extrabold text-slate-900 whitespace-nowrap">{m(total)}</span>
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
              <span className="text-sm font-semibold text-slate-600 shrink-0">Costo del delivery</span>
              <input value={costoTxt} onChange={(e) => setCostoTxt(e.target.value)} type="number" inputMode="decimal" min="0" max="500" step="0.5" placeholder="0.00" className={campo} />
            </label>
          )}
          <label className="flex items-center gap-3 mt-3">
            <span className="text-sm font-semibold text-slate-600 shrink-0">Pago</span>
            <select value={metodo} onChange={(e) => setMetodo(e.target.value)} className={campo}>
              {Object.entries(METODOS)
                .filter(([id]) => id !== 'mixto' || d.metodoPago === 'mixto')
                .map(([id, nombre]) => (
                  <option key={id} value={id}>
                    {id === 'mixto' ? `Mixto: ${(d.pagos || []).map((x) => `${nombreMetodo(x.metodo)} ${x.monto.toFixed(2)}`).join(' + ')}` : nombre}
                  </option>
                ))}
            </select>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_2fr] gap-2 mt-3">
            <Boton variante="secundario" disabled={ocupado} onClick={() => setMotivo('')}>
              <Undo2 size={17} /> {deWsp(p) ? 'Rechazar' : 'Devolver'}
            </Boton>
            <Boton variante="secundario" disabled={ocupado} onClick={revisar}>
              <ClipboardPen size={17} /> Editar
            </Boton>
            <Boton variante="cobrar" disabled={ocupado} onClick={registrar} className="col-span-2 sm:col-span-1">
              <Check size={18} /> {aceptando ? 'Registrando...' : 'Aceptar pedido'}
            </Boton>
          </div>
        </>
      ) : (
        <div className="mt-3">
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

export function ItemsPedido({ pedido: p }: { pedido: Pedido }) {
  return (
    <>
      <ul className="my-3 py-2 border-y border-slate-100 text-sm text-slate-800 space-y-1">
        {p.items.map((it) => (
          <li key={claveItem(it)} className="flex gap-2">
            <span className="font-bold w-8 shrink-0">{it.cantidad}×</span>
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
