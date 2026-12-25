import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Printer, Share2, X } from 'lucide-react';
import { useGetConfigQuery } from '../services/api';
import type { Venta } from '../types';
import { descargarComprobante, imprimirComprobante, prepararPdf } from '../utils/comprobantePdf';
import { desglosarIgv, fechaHora, mensajeError, nombreMetodo, pagosDe } from '../utils/formato';
import { esMovil } from '../utils/pantalla';
import { Boton, BotonIcono } from './ui';
import { Modal } from './Modal';
import { useToast } from './Toast';

const RUC_DE_EJEMPLO = '20123456789';

/** Detalle de una venta con opciones para imprimir o descargar el comprobante. */
export function VentaDetalle({ venta, onClose, recienCreada = false }: { venta: Venta | null; onClose: () => void; recienCreada?: boolean }) {
  return (
    <Modal open={!!venta} onClose={onClose}>
      {venta && <Contenido venta={venta} onClose={onClose} recienCreada={recienCreada} />}
    </Modal>
  );
}

function Contenido({ venta: v, onClose, recienCreada }: { venta: Venta; onClose: () => void; recienCreada: boolean }) {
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

  const generar = async (accion: typeof descargarComprobante) => {
    setOcupado(true);
    try {
      await accion(v, cfg, moneda, igvActual);
    } catch (e) {
      toast('No se pudo generar el comprobante: ' + mensajeError(e), 'err');
    } finally {
      setOcupado(false);
    }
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
          <h3 className="text-xl font-extrabold text-slate-900">{v.numeroComprobante}</h3>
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

      {cfg?.ruc === RUC_DE_EJEMPLO && (
        <p className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-3 py-2 text-xs mb-4">
          El comprobante sale con un RUC de ejemplo. El administrador debe cambiarlo en Configuración.
        </p>
      )}

      <Dato k="Fecha" valor={fechaHora(v.createdAt)} />
      <Dato k="Cajero" valor={v.cajero} />
      <Dato k="Cliente" valor={v.clienteNombre} />
      <Dato k={v.tipoComprobante === 'factura' ? 'RUC' : 'DNI'} valor={v.clienteDocumento} />
      {v.delivery && <Dato k="Entregar en" valor={v.deliveryDireccion} />}
      {v.delivery && <Dato k="Contacto" valor={v.deliveryContacto} />}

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
      <div className="grid grid-cols-2 gap-2">
        <Boton variante={recienCreada ? 'secundario' : 'primario'} disabled={!cfg || ocupado} onClick={() => generar(imprimirComprobante)}>
          {movil ? <Share2 size={18} /> : <Printer size={18} />} {movil ? 'Compartir' : 'Imprimir'}
        </Boton>
        <Boton variante="secundario" disabled={!cfg || ocupado} onClick={() => generar(descargarComprobante)}>
          <Download size={18} /> <span className="whitespace-nowrap">Descargar PDF</span>
        </Boton>
      </div>
      {recienCreada && (
        <Boton onClick={onClose} className="w-full">
          Nueva venta
        </Boton>
      )}
      </div>
    </div>
  );
}
