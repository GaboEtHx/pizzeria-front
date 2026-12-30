import { useMemo, useState } from 'react';
import { useAnularVentaMutation, useGetConfigQuery, useGetVentasAnuladasQuery, useGetVentasQuery, useMarcarSalidaMutation } from '../services/api';
import { useAppSelector } from '../app/hooks';
import { Ban, Bike, CheckCircle2, ChevronRight, Eye, Pencil, ReceiptText, TriangleAlert } from 'lucide-react';
import { Aviso, Boton, BotonIcono, Buscador, Cargando, EstadoPago, IconoMetodo, Monto, Opciones, Origen, Titulo, TituloVentana, Vacio, campo, etiqueta, tarjeta } from '../components/ui';
import { useCabeTablaAncha } from '../utils/pantalla';
import { Modal } from '../components/Modal';
import { useConfirmar } from '../components/Confirmar';
import { CobrarVenta } from '../components/CobrarVenta';
import { VentaDetalle, sePuedeEditar, useEditarVenta } from '../components/VentaDetalle';
import { celularPeru } from '../utils/whatsapp';
import { fechaHora, fechaLima, horaLima, mensajeError, nombreMetodo, saldoDe } from '../utils/formato';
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
  const { data: sistemaCfg } = useGetConfigQuery('sistema');
  const [anularVenta, { isLoading: anulando }] = useAnularVentaMutation();
  const { role } = useAppSelector((s) => s.auth);
  const [marcarSalida, { isLoading: marcando }] = useMarcarSalidaMutation();
  const toast = useToast();
  const confirmar = useConfirmar();
  const puedeAnular = role === 'admin' || role === 'jefe';

  const [verAnuladas, setVerAnuladas] = useState(false);
  const validas = useGetVentasQuery();
  const anuladas = useGetVentasAnuladasQuery(undefined, { skip: !puedeAnular || !verAnuladas });
  const { data: ventas = [], isLoading } = verAnuladas ? anuladas : validas;
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [porCobrar, setPorCobrar] = useState<Venta | null>(null);
  const editar = useEditarVenta();
  const [porAnular, setPorAnular] = useState<Venta | null>(null);
  const [motivo, setMotivo] = useState('');

  const [filtro, setFiltro] = useState<Filtro>('hoy');
  const [detalle, setDetalle] = useState<Venta | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [limite, setLimite] = useState(POR_PAGINA);
  const cabeTabla = useCabeTablaAncha();

  const currency = sistemaCfg?.currency || 'S/';
  const conBotonAnular = puedeAnular && !verAnuladas;

  const deLaBusqueda = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return [...ventas]
      .filter((v) => dentroDeFiltro(v.createdAt, filtro))
      .filter(
        (v) =>
          !q ||
          v.numeroComprobante.toLowerCase().includes(q) ||
          (v.clienteNombre || '').toLowerCase().includes(q) ||
          (v.cajero || '').toLowerCase().includes(q) ||
          (v.mozo || '').toLowerCase().includes(q) ||
          (v.origen || '').includes(q),
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [ventas, filtro, busqueda]);

  const pendientes = verAnuladas ? [] : deLaBusqueda.filter((v) => saldoDe(v) > 0);
  const filtradas = soloPendientes && !verAnuladas ? pendientes : deLaBusqueda;
  const totalPendiente = pendientes.reduce((s, v) => s + saldoDe(v), 0);
  const totalFiltrado = filtradas.reduce((s, v) => s + v.total, 0);

  const pedirAnular = (v: Venta) => {
    setMotivo('');
    setPorAnular(v);
  };

  const confirmarAnular = async () => {
    if (!porAnular) return;
    if (motivo.trim().length < 3) return toast('Escribe el motivo de la anulación', 'err');
    try {
      await anularVenta({ id: porAnular.id, motivo: motivo.trim() }).unwrap();
      toast('Venta anulada');
      setPorAnular(null);
    } catch (e: any) {
      toast(mensajeError(e), 'err');
    }
  };

  if (isLoading) return <Cargando label="Cargando ventas..." />;

  const visibles = filtradas.slice(0, limite);
  const m = (n: number) => `${currency} ${n.toFixed(2)}`;
  const etiquetaDelivery = (v: Venta) =>
    v.salioAt ? (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-albahaca-texto bg-albahaca-suave px-2 py-0.5 rounded-md whitespace-nowrap">
        <CheckCircle2 size={13} /> Salió {horaLima(v.salioAt)}
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-marca-texto bg-marca-suave px-2 py-0.5 rounded-md whitespace-nowrap">
        <Bike size={13} /> Delivery
      </span>
    );

  // Solo los deliveries recientes: los de otros días ya se entregaron aunque nadie los marcara
  const porSalir = (v: Venta) => v.delivery && !v.salioAt && !v.anuladaAt && Date.now() - new Date(v.createdAt).getTime() < 12 * 3600_000;
  const salio = async (v: Venta) => {
    if (!(await confirmar(`¿El pedido ${v.numeroComprobante}${v.clienteNombre ? ` de ${v.clienteNombre}` : ''} ya salió del local?`, { si: 'Sí, ya salió' }))) return;
    try {
      const { avisado } = await marcarSalida(v.id).unwrap();
      toast(avisado ? `Salida marcada. ${v.mozo} recibió el aviso en Telegram` : 'Salida marcada');
      // Nadie recibió el aviso: se abre el detalle, donde está el botón para escribirle al cliente
      if (!avisado && celularPeru(v.deliveryContacto)) setDetalle(v);
    } catch (e) {
      toast(mensajeError(e), 'err');
    }
  };
  const botonSalio = (v: Venta, clase = '') => (
    <Boton disabled={marcando} onClick={() => salio(v)} className={`whitespace-nowrap ${clase}`}>
      <Bike size={17} /> Salió del local
    </Boton>
  );

  const debe = (v: Venta) => !v.anuladaAt && saldoDe(v) > 0;
  const botonPagado = (v: Venta, clase = '') => (
    <Boton variante="cobrar" onClick={() => setPorCobrar(v)} className={`whitespace-nowrap ${clase}`}>
      <CheckCircle2 size={17} /> Marcar pagado
    </Boton>
  );

  return (
    <div>
      <Titulo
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

      {/* Cuánto se vendió y cuánto de eso ya se cobró */}
      <div className={`${tarjeta} p-4 mb-3`}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <p>
            <Monto n={totalFiltrado} moneda={currency} className="block text-[2rem] leading-none text-slate-900" />
            <span className="text-sm font-semibold text-slate-600">
              {filtradas.length} {filtradas.length === 1 ? 'venta' : 'ventas'}{verAnuladas && (filtradas.length === 1 ? ' anulada' : ' anuladas')} en total
            </span>
          </p>
          {!verAnuladas && filtradas.length > 0 && (
            <p className={`text-right text-sm font-bold ${pendientes.length ? 'text-amber-800' : 'text-albahaca-texto'}`}>
              {pendientes.length ? <>{m(totalPendiente)} por cobrar</> : 'Todo cobrado'}
            </p>
          )}
        </div>
        {!verAnuladas && totalFiltrado > 0 && (
          <div aria-hidden="true" className="h-2.5 rounded-full bg-sol overflow-hidden mt-3">
            <div className="crece h-full bg-albahaca transition-[width] duration-500" style={{ width: `${Math.max(0, 100 - (totalPendiente / totalFiltrado) * 100)}%` }} />
          </div>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-2 mb-3">
        <Buscador value={busqueda} onChange={(e) => setBusqueda(e.target.value)} onBorrar={() => setBusqueda('')} aria-label="Buscar ventas" placeholder="Comprobante, cliente, cajero o mozo" className="flex-1" />
        <Opciones
          label="Mostrar"
          llenar
          valor={verAnuladas ? 'anuladas' : soloPendientes ? 'pendientes' : 'todas'}
          onChange={(x) => {
            setVerAnuladas(x === 'anuladas');
            setSoloPendientes(x === 'pendientes');
          }}
          opciones={[
            { id: 'todas', texto: 'Todas' },
            { id: 'pendientes', texto: <>Por cobrar {!verAnuladas && pendientes.length > 0 && <span key={pendientes.length} className="salta min-w-6 h-6 px-1.5 rounded-full bg-sol text-sobre-sol text-[13px] font-extrabold inline-flex items-center justify-center">{pendientes.length}</span>}</> },
            ...(puedeAnular ? [{ id: 'anuladas' as const, texto: 'Anuladas' }] : []),
          ]}
        />
      </div>

      {filtradas.length === 0 ? (
        <div className={tarjeta}>
          <Vacio icono={soloPendientes && !verAnuladas && !busqueda ? CheckCircle2 : ReceiptText}>{busqueda ? 'Ninguna venta coincide con la búsqueda' : soloPendientes && !verAnuladas ? 'Todo está pagado en este periodo' : 'Sin ventas en este periodo'}</Vacio>
        </div>
      ) : cabeTabla ? (
        <div className={`${tarjeta} overflow-x-auto`}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-[13px] text-slate-600">
                <th className="px-3 xl:px-4 py-3 font-bold">Comprobante</th>
                <th className="px-3 xl:px-4 py-3 font-bold">Fecha</th>
                <th className="px-3 xl:px-4 py-3 font-bold">Cliente</th>
                <th className="px-3 xl:px-4 py-3 font-bold">Pago</th>
                <th className="px-3 xl:px-4 py-3 font-bold hidden xl:table-cell">Cajero</th>
                <th className="px-3 xl:px-4 py-3 font-bold text-right">Total</th>
                <th className="px-3 xl:px-4 py-3 font-bold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((v) => (
                <tr key={v.id} className="border-b border-slate-100 last:border-0 hover:bg-realce">
                  <td className="px-3 xl:px-4 py-2.5 font-extrabold text-slate-900 whitespace-nowrap">
                    {v.numeroComprobante}
                    <span className="flex flex-col xl:flex-row items-start gap-1 mt-0.5">
                      <Origen venta={v} />
                      {v.delivery && etiquetaDelivery(v)}
                    </span>
                  </td>
                  <td className="px-3 xl:px-4 py-2 text-slate-600 whitespace-nowrap">{fechaHora(v.createdAt)}</td>
                  <td className="px-3 xl:px-4 py-2 font-semibold text-slate-800">{v.clienteNombre || '—'}</td>
                  <td className="px-3 xl:px-4 py-2 text-slate-600">
                    <span className="flex items-center gap-2">
                      <IconoMetodo id={v.metodoPago} />
                      <span className="flex flex-col items-start gap-0.5 font-semibold">
                        {nombreMetodo(v.metodoPago)}
                        {!v.anuladaAt && <EstadoPago venta={v} />}
                      </span>
                    </span>
                  </td>
                  <td className="px-3 xl:px-4 py-2 text-slate-600 hidden xl:table-cell">
                    {v.cajero || '—'}
                    {v.mozo && <span className="block text-xs text-slate-500">{v.origen === 'whatsapp' ? 'Lo pasó' : 'Mozo'}: {v.mozo}</span>}
                  </td>
                  <td className="px-3 xl:px-4 py-2 text-right font-extrabold text-base text-slate-900 whitespace-nowrap">{m(v.total)}</td>
                  <td className="px-2 py-1 text-right whitespace-nowrap">
                    <span className="inline-flex flex-col xl:flex-row gap-1 mr-1 align-middle">
                      {porSalir(v) && botonSalio(v)}
                      {debe(v) && botonPagado(v)}
                    </span>
                    {sePuedeEditar(v) && (
                      <BotonIcono label={`Editar ${v.numeroComprobante}`} tono="azul" onClick={() => editar(v)}>
                        <Pencil size={17} />
                      </BotonIcono>
                    )}
                    <BotonIcono label={`Ver ${v.numeroComprobante}`} tono="azul" onClick={() => setDetalle(v)}>
                      <Eye size={18} />
                    </BotonIcono>
                    {conBotonAnular && (
                      <BotonIcono label={`Anular ${v.numeroComprobante}`} tono="rojo" onClick={() => pedirAnular(v)}>
                        <Ban size={18} />
                      </BotonIcono>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {visibles.map((v) => (
            <li key={v.id} className={`${tarjeta} overflow-hidden`}>
              <div className="flex items-center">
              <button onClick={() => setDetalle(v)} aria-label={`Ver ${v.numeroComprobante}`} className="flex-1 min-w-0 text-left pl-4 pr-2 py-3 active:bg-realce flex items-center gap-2">
                <IconoMetodo id={v.metodoPago} className="w-10 h-10 mr-1.5" />
                <span className="flex-1 min-w-0">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-extrabold text-slate-900 text-[15px] truncate">{v.clienteNombre || 'Cliente sin nombre'}</span>
                    <span className="font-titular text-xl text-slate-900 whitespace-nowrap">{m(v.total)}</span>
                  </span>
                  <span className="flex items-baseline justify-between gap-3 text-[13px] text-slate-600 mt-0.5">
                    <span className="truncate">{v.numeroComprobante}, {nombreMetodo(v.metodoPago)}</span>
                    {!v.anuladaAt && <EstadoPago venta={v} />}
                  </span>
                  <span className="flex items-center justify-between gap-3 text-[13px] text-slate-600 mt-0.5">
                    <span className="truncate">
                      {fechaHora(v.createdAt)}
                      {v.cajero && `, ${v.cajero}`}
                    </span>
                    <span className="flex gap-1 shrink-0">
                      {v.delivery && etiquetaDelivery(v)}
                      <Origen venta={v} />
                    </span>
                  </span>
                </span>
                {!conBotonAnular && <ChevronRight size={18} className="text-slate-400 shrink-0" />}
              </button>
              {conBotonAnular && (
                <BotonIcono label={`Anular ${v.numeroComprobante}`} tono="rojo" className="mr-1" onClick={() => pedirAnular(v)}>
                  <Ban size={18} />
                </BotonIcono>
              )}
              </div>
              {(debe(v) || porSalir(v)) && (
                <div className="px-4 pb-3 flex flex-wrap gap-2">
                  {debe(v) && botonPagado(v, 'flex-1')}
                  {porSalir(v) && botonSalio(v, 'flex-1')}
                </div>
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
      <Modal open={!!porAnular} onClose={() => setPorAnular(null)}>
        <TituloVentana onClose={() => setPorAnular(null)}>Anular {porAnular?.numeroComprobante}</TituloVentana>
        <Aviso tono="rojo" icono={TriangleAlert} className="mb-4">
          Dejará de sumar en la caja y en las estadísticas. Quedará registrado quién la anuló y por qué, y no se puede revertir.
        </Aviso>
        <label className="block">
          <span className={etiqueta}>Motivo</span>
          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={200} placeholder="Ej.: el cliente canceló el pedido" className={campo} />
        </label>
        <div className="flex gap-3 mt-6">
          <Boton variante="secundario" onClick={() => setPorAnular(null)} className="flex-1">
            Volver
          </Boton>
          <Boton variante="alerta" onClick={confirmarAnular} disabled={anulando} className="flex-1">
            {anulando ? 'Anulando...' : 'Anular venta'}
          </Boton>
        </div>
      </Modal>
      <Modal open={!!porCobrar} onClose={() => setPorCobrar(null)}>
        {porCobrar && (
          <>
            <TituloVentana onClose={() => setPorCobrar(null)} detalle={[porCobrar.clienteNombre, porCobrar.mesa].filter(Boolean).join(', ') || 'Cliente sin nombre'}>
              Cobrar {porCobrar.numeroComprobante}
            </TituloVentana>
            <CobrarVenta venta={porCobrar} onCobrada={() => setPorCobrar(null)} />
            <Boton variante="secundario" onClick={() => setPorCobrar(null)} className="w-full mt-3">
              Volver
            </Boton>
          </>
        )}
      </Modal>
      <VentaDetalle venta={detalle && (ventas.find((v) => v.id === detalle.id) || detalle)} onClose={() => setDetalle(null)} />
    </div>
  );
}
