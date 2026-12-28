import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ChefHat, Download, MessageCircle, Pencil, Printer, Settings2, Share2, X } from 'lucide-react';
import { useGetConfigQuery, useQuitarCobroMutation } from '../services/api';
import { useAppSelector } from '../app/hooks';
import type { Venta } from '../types';
import { descargarComprobante, imprimirComprobante, prepararPdf, vaACocina, type Hoja } from '../utils/comprobantePdf';
import { imprimirDirecto } from '../utils/impresionDirecta';
import { celularPeru, enlaceWhatsapp, textoSalida } from '../utils/whatsapp';
import { editarEnVenta, leerBorrador } from '../utils/borrador';
import { cobrosDe, desglosarIgv, fechaHora, mensajeError, nombreComprobante, nombreMetodo, saldoDe } from '../utils/formato';
import { porciones } from '../utils/sabores';
import { esMovil } from '../utils/pantalla';
import { CobrarVenta } from './CobrarVenta';
import { Boton, BotonIcono, EstadoPago, Origen, VerMapa } from './ui';
import { Modal } from './Modal';
import { useToast } from './Toast';

interface Props {
  venta: Venta;
  onClose: () => void;
  recienCreada?: boolean;
  /** Botón final de una venta recién creada. Por defecto "Nueva venta", que solo cierra. */
  siguiente?: { texto: string; ir: () => void };
}

/** Detalle de una venta con opciones para imprimir o descargar el comprobante. */
export function VentaDetalle({ venta, ...resto }: Omit<Props, 'venta'> & { venta: Venta | null }) {
  return (
    <Modal open={!!venta} onClose={resto.onClose}>
      {venta && <Contenido venta={venta} {...resto} />}
    </Modal>
  );
}

/** Solo las del turno: una venta de otro día ya se entregó. */
export const sePuedeEditar = (v: Venta) =>
  !v.anuladaAt && ['PENDIENTE', 'NO_APLICA'].includes(v.sunatEstado) && Date.now() - new Date(v.createdAt).getTime() < 12 * 3600_000;

/** Lleva la venta a la pantalla de venta para agregar o quitar productos. */
export function useEditarVenta() {
  const { username } = useAppSelector((s) => s.auth);
  const navigate = useNavigate();
  return (v: Venta) => {
    if (leerBorrador(username).items?.length && !confirm('En Vender hay un pedido sin terminar. ¿Reemplazarlo por este?')) return;
    editarEnVenta(username, v);
    navigate('/nueva-venta');
  };
}

function Contenido({ venta, onClose, recienCreada = false, siguiente }: Props) {
  const [v, setV] = useState(venta);
  useEffect(() => setV(venta), [venta]);
  const [quitarCobro, { isLoading: quitando }] = useQuitarCobroMutation();
  const editar = useEditarVenta();
  // El pedido simple usa los datos del negocio de la boleta
  const { data: cfg } = useGetConfigQuery(v.tipoComprobante === 'factura' ? 'factura' : 'boleta');
  const { data: sistema } = useGetConfigQuery('sistema');
  const [ocupado, setOcupado] = useState(false);
  const toast = useToast();
  const movil = esMovil();
  useEffect(prepararPdf, []);

  const moneda = sistema?.currency || 'S/';
  const igvActual = Number(sistema?.igv ?? 18);
  const tasa = v.igv ?? igvActual;
  const { base, igv } = desglosarIgv(v.total, tasa);
  const m = (n: number) => `${moneda} ${n.toFixed(2)}`;

  // La cocina recibe su ticket al registrar la venta. Al reimprimir desde Ventas va aparte,
  // para no pedir dos veces el mismo plato.
  const celular = celularPeru(v.deliveryContacto);
  const cocina = vaACocina(v);
  const hojas: Hoja[] = recienCreada && cocina ? ['boleta', 'cocina'] : ['boleta'];

  const generar = async (accion: typeof imprimirComprobante, cuales?: Hoja[]) => {
    setOcupado(true);
    try {
      await accion(v, cfg, moneda, igvActual, cuales);
    } catch (e) {
      toast('No se pudo generar el comprobante: ' + mensajeError(e), 'err');
    } finally {
      setOcupado(false);
    }
  };

  const volverAPendiente = async () => {
    if (!confirm('¿Quitar la marca de pagado? La venta volverá a "Pendiente de pago".')) return;
    try {
      const r = await quitarCobro(v.id).unwrap();
      setV((x) => ({ ...r.venta, cambios: x.cambios }));
    } catch (e) {
      toast(mensajeError(e), 'err');
    }
  };

  /** Directo a la predeterminada. Sin el programa instalado, abre la ventana del navegador. */
  const imprimir: typeof imprimirComprobante = async (...datos) => {
    const impresora = await imprimirDirecto(...datos);
    if (impresora) return toast(`Enviado a ${impresora}`);
    toast('Esta PC no tiene la impresión directa. Se abrió la ventana del navegador');
    await imprimirComprobante(...datos);
  };

  const Dato = ({ k, valor }: { k: string; valor?: string }) =>
    valor ? (
      <div className="flex justify-between gap-4 text-sm py-0.5">
        <span className="text-slate-500 shrink-0">{k}</span>
        <span className="text-slate-700 font-medium text-right break-words min-w-0">{valor}</span>
      </div>
    ) : null;

  return (
    <div>
      {recienCreada && (
        <p className="bg-emerald-50 text-emerald-800 rounded-xl px-3 py-2.5 text-sm font-bold mb-4 flex items-center gap-2"><CheckCircle2 size={18} /> {v.cambios ? 'Pedido actualizado' : 'Venta registrada'}</p>
      )}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <p className="text-sm text-slate-500">{nombreComprobante(v.tipoComprobante)}</p>
          <h3 className="text-xl font-extrabold text-slate-900 mb-1">{v.numeroComprobante}</h3>
          <span className="flex gap-1">
            <Origen venta={v} />
            {!v.anuladaAt && <EstadoPago venta={v} />}
          </span>
        </div>
        <BotonIcono label="Cerrar" onClick={onClose} className="-mr-2 -mt-1">
          <X size={20} />
        </BotonIcono>
      </div>

      {v.anuladaAt && (
        <p className="bg-red-50 border border-red-200 text-red-800 rounded-xl px-3 py-2 text-sm mb-4">
          <strong>Venta anulada</strong> el {fechaHora(v.anuladaAt)} por {v.anuladaPor}. Motivo: {v.motivoAnulacion}
        </p>
      )}

      <Dato k="Fecha" valor={fechaHora(v.createdAt)} />
      <Dato k="Cajero" valor={v.cajero} />
      {v.editadaAt && <Dato k="Editado" valor={`${fechaHora(v.editadaAt)}, ${v.editadaPor}`} />}
      <Dato k={v.origen === 'whatsapp' ? 'WhatsApp, lo pasó' : 'Mozo'} valor={v.mozo || undefined} />
      <Dato k="Mesa o nota" valor={v.mesa || undefined} />
      <Dato k="Cliente" valor={v.clienteNombre} />
      <Dato k={v.tipoComprobante === 'factura' ? 'RUC' : 'DNI'} valor={v.clienteDocumento} />
      {v.delivery && <Dato k="Entregar en" valor={v.deliveryDireccion} />}
      {v.delivery && <VerMapa enlace={v.deliveryReferencia} />}
      {v.delivery && <Dato k="Contacto" valor={v.deliveryContacto} />}
      {v.salioAt && <Dato k="Salió del local" valor={`${fechaHora(v.salioAt)}, ${v.salioPor}`} />}
      {v.salioAt && celular && (
        <a
          href={enlaceWhatsapp(celular, textoSalida(v))}
          target="_blank"
          rel="noreferrer"
          className="w-full min-h-11 mt-2 rounded-xl bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
        >
          <MessageCircle size={18} /> Avisar al cliente por WhatsApp
        </a>
      )}

      <table className="w-full text-sm my-4 border-y border-slate-200">
        <tbody>
          {v.items.map((it, i) => (
            <tr key={i} className="border-b border-slate-100 last:border-0">
              <td className="py-2 pr-2 text-slate-500 align-top w-8">{it.cantidad}×</td>
              <td className="py-2 text-slate-800">
                {it.producto}
                {!!it.sabores?.length && <span className="block text-[13px]">{porciones(it.sabores).join(', ')}</span>}
                <span className="block text-xs text-slate-500">{m(it.precio)} c/u</span>
              </td>
              <td className="py-2 text-right font-semibold text-slate-700 align-top whitespace-nowrap">{m(it.precio * it.cantidad)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {v.delivery && v.costoDelivery != null && <Dato k="Delivery" valor={m(v.costoDelivery)} />}

      {v.tipoComprobante !== 'simple' && <Dato k="Op. gravada" valor={m(base)} />}
      {v.tipoComprobante !== 'simple' && <Dato k={`IGV (${tasa}%)`} valor={m(igv)} />}
      <div className="flex justify-between items-baseline py-1">
        <span className="font-bold text-slate-700">Total</span>
        <span className="text-xl font-extrabold text-slate-900">{m(v.total)}</span>
      </div>
      {cobrosDe(v).map((p) => (
        <Dato key={p.metodo} k={`Pagado con ${nombreMetodo(p.metodo).toLowerCase()}`} valor={m(p.monto)} />
      ))}
      {v.pagadoAt && <Dato k="Cobrado" valor={`${fechaHora(v.pagadoAt)}, ${v.pagadoPor}`} />}
      {!v.anuladaAt && saldoDe(v) > 0 && (
        <div className="mt-2">
          <CobrarVenta key={saldoDe(v)} venta={v} onCobrada={(x) => setV((antes) => ({ ...x, cambios: antes.cambios }))} />
        </div>
      )}
      {!v.anuladaAt && !!v.montoPagado && v.pagadoAt !== undefined && sePuedeEditar(v) && (
        <button onClick={volverAPendiente} disabled={quitando} className="min-h-11 text-sm font-semibold text-slate-600 underline">
          Quitar la marca de pagado
        </button>
      )}

      <div className="sticky bottom-[calc(-1.25rem-env(safe-area-inset-bottom))] sm:-bottom-6 -mx-5 sm:-mx-6 px-5 sm:px-6 mt-3 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 -mb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:-mb-6 bg-elevado space-y-2">
      {!movil && (
        <Boton disabled={!cfg || ocupado} onClick={() => generar(imprimir, hojas)} className="w-full min-h-12 text-base">
          <Printer size={19} /> {hojas.length > 1 ? (v.tipoComprobante === 'simple' ? 'Imprimir pedido y cocina' : `Imprimir ${v.tipoComprobante} y cocina`) : 'Imprimir'}
        </Boton>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Boton variante={movil && !recienCreada ? 'primario' : 'secundario'} disabled={!cfg || ocupado} onClick={() => generar(imprimirComprobante, movil ? undefined : hojas)}>
          {movil ? <Share2 size={18} /> : <Settings2 size={18} />} <span className="whitespace-nowrap">{movil ? 'Compartir' : 'Elegir impresora'}</span>
        </Boton>
        <Boton variante="secundario" disabled={!cfg || ocupado} onClick={() => generar(descargarComprobante)}>
          <Download size={18} /> <span className="whitespace-nowrap">Descargar PDF</span>
        </Boton>
        {!movil && !recienCreada && cocina && (
          <Boton variante="secundario" disabled={!cfg || ocupado} onClick={() => generar(imprimir, ['cocina'])} className={sePuedeEditar(v) ? '' : 'col-span-2'}>
            <ChefHat size={18} /> <span className="whitespace-nowrap">Ticket cocina</span>
          </Boton>
        )}
        {!recienCreada && sePuedeEditar(v) && (
          <Boton variante="secundario" onClick={() => editar(v)} className={!movil && cocina ? '' : 'col-span-2'}>
            <Pencil size={17} /> Editar pedido
          </Boton>
        )}
      </div>
      {recienCreada && (
        <Boton variante={movil ? 'primario' : 'secundario'} onClick={siguiente?.ir || onClose} className="w-full">
          {siguiente?.texto || 'Nueva venta'}
        </Boton>
      )}
      </div>
    </div>
  );
}
