import { useEffect, useState } from 'react';
import { CheckCircle2, ChefHat, Download, MessageCircle, Printer, Settings2, Share2, X } from 'lucide-react';
import { useGetConfigQuery } from '../services/api';
import type { Venta } from '../types';
import { descargarComprobante, imprimirComprobante, prepararPdf, vaACocina, type Hoja } from '../utils/comprobantePdf';
import { imprimirDirecto } from '../utils/impresionDirecta';
import { celularPeru, enlaceWhatsapp, textoSalida } from '../utils/whatsapp';
import { desglosarIgv, fechaHora, mensajeError, nombreMetodo, pagosDe } from '../utils/formato';
import { esMovil } from '../utils/pantalla';
import { Boton, BotonIcono, Origen } from './ui';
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

function Contenido({ venta: v, onClose, recienCreada = false, siguiente }: Props) {
  const { data: cfg } = useGetConfigQuery(v.tipoComprobante);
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
        <p className="bg-emerald-50 text-emerald-800 rounded-xl px-3 py-2.5 text-sm font-bold mb-4 flex items-center gap-2"><CheckCircle2 size={18} /> Venta registrada</p>
      )}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <p className="text-sm text-slate-500">{v.tipoComprobante === 'factura' ? 'Factura' : 'Boleta de venta'}</p>
          <h3 className="text-xl font-extrabold text-slate-900 mb-1">{v.numeroComprobante}</h3>
          <Origen venta={v} />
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
      <Dato k={v.origen === 'whatsapp' ? 'WhatsApp, lo pasó' : 'Mozo'} valor={v.mozo || undefined} />
      <Dato k="Mesa o nota" valor={v.mesa || undefined} />
      <Dato k="Cliente" valor={v.clienteNombre} />
      <Dato k={v.tipoComprobante === 'factura' ? 'RUC' : 'DNI'} valor={v.clienteDocumento} />
      {v.delivery && <Dato k="Entregar en" valor={v.deliveryDireccion} />}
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
                <span className="block text-xs text-slate-500">{m(it.precio)} c/u</span>
              </td>
              <td className="py-2 text-right font-semibold text-slate-700 align-top whitespace-nowrap">{m(it.precio * it.cantidad)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {v.delivery && v.costoDelivery != null && <Dato k="Delivery" valor={m(v.costoDelivery)} />}

      <Dato k="Op. gravada" valor={m(base)} />
      <Dato k={`IGV (${tasa}%)`} valor={m(igv)} />
      <div className="flex justify-between items-baseline py-1">
        <span className="font-bold text-slate-700">Total</span>
        <span className="text-xl font-extrabold text-slate-900">{m(v.total)}</span>
      </div>
      {pagosDe(v).map((p) => (
        <Dato key={p.metodo} k={`Pago ${nombreMetodo(p.metodo).toLowerCase()}`} valor={m(p.monto)} />
      ))}

      <div className="sticky bottom-[calc(-1.25rem-env(safe-area-inset-bottom))] sm:-bottom-6 -mx-5 sm:-mx-6 px-5 sm:px-6 mt-3 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 -mb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:-mb-6 bg-elevado space-y-2">
      {!movil && (
        <Boton disabled={!cfg || ocupado} onClick={() => generar(imprimir, hojas)} className="w-full min-h-12 text-base">
          <Printer size={19} /> {hojas.length > 1 ? 'Imprimir boleta y cocina' : 'Imprimir'}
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
          <Boton variante="secundario" disabled={!cfg || ocupado} onClick={() => generar(imprimir, ['cocina'])} className="col-span-2">
            <ChefHat size={18} /> Imprimir ticket de cocina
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
