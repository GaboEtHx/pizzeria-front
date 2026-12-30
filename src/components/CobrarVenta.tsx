import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useCobrarVentaMutation, useGetConfigQuery } from '../services/api';
import { METODOS, mensajeError, nombreMetodo, redondear, saldoDe } from '../utils/formato';
import type { Venta } from '../types';
import { Boton, Cuadre, ElegirMetodo, IconoMetodo, Monto, campo } from './ui';
import { useToast } from './Toast';

const SIMPLES = Object.keys(METODOS).filter((k) => k !== 'mixto');

/** Cobra lo que falta de una venta, con el método que eligió el cliente al pedir ya puesto. */
export function CobrarVenta({ venta: v, onCobrada }: { venta: Venta; onCobrada: (v: Venta) => void }) {
  const { data: sistema } = useGetConfigQuery('sistema');
  const [cobrar, { isLoading }] = useCobrarVentaMutation();
  const toast = useToast();
  const m = (n: number) => `${sistema?.currency || 'S/'} ${n.toFixed(2)}`;
  const saldo = saldoDe(v);
  // Con una parte ya pagada, el desglose guardado es de toda la venta: se empieza de cero
  const [metodo, setMetodo] = useState(v.montoPagado && v.metodoPago === 'mixto' ? 'efectivo' : v.metodoPago);
  const [montos, setMontos] = useState<Record<string, string>>(() =>
    v.montoPagado ? {} : Object.fromEntries((v.pagos || []).map((p) => [p.metodo, String(p.monto)])),
  );
  const partes = SIMPLES.map((k) => ({ metodo: k, monto: redondear(Number(montos[k]) || 0) })).filter((p) => p.monto > 0);
  const falta = redondear(saldo - partes.reduce((s, p) => s + p.monto, 0));

  const marcar = async () => {
    try {
      const { venta } = await cobrar({ id: v.id, pagos: metodo === 'mixto' ? partes : [{ metodo, monto: saldo }] }).unwrap();
      toast(`${v.numeroComprobante} marcada como pagada`);
      onCobrada(venta);
    } catch (e) {
      toast(mensajeError(e), 'err');
    }
  };

  return (
    <div className="bg-sol-suave rounded-2xl p-3.5 space-y-3">
      <p className="flex items-center justify-between gap-3 text-[15px] font-extrabold text-slate-900">
        {v.montoPagado ? 'Falta cobrar' : 'Pendiente de pago'} <Monto n={saldo} moneda={sistema?.currency || 'S/'} className="text-2xl" />
      </p>
      <div>
        <span className="block text-sm font-bold text-slate-700 mb-1.5">Pagó con</span>
        <ElegirMetodo label="Pagó con" ids={Object.keys(METODOS)} valor={metodo} onChange={setMetodo} />
      </div>
      {metodo === 'mixto' && (
        <div className="entra space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {SIMPLES.map((k) => (
              <label key={k} className="text-sm font-bold text-slate-700">
                <span className="flex items-center gap-1.5 mb-1"><IconoMetodo id={k} className="w-7 h-7" /> {nombreMetodo(k)}</span>
                <input type="number" inputMode="decimal" min={0} step="0.10" placeholder="0.00" value={montos[k] || ''} onChange={(e) => setMontos({ ...montos, [k]: e.target.value })} className={`${campo} text-right`} />
              </label>
            ))}
          </div>
          <Cuadre falta={falta} total={saldo} m={m} />
        </div>
      )}
      <Boton variante="cobrar" onClick={marcar} disabled={isLoading || (metodo === 'mixto' && falta !== 0)} className="ancho w-full min-h-12 !text-base">
        <CheckCircle2 size={20} /> {isLoading ? 'Guardando...' : 'Marcar como pagado'}
      </Boton>
    </div>
  );
}
