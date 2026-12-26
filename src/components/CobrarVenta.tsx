import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useCobrarVentaMutation, useGetConfigQuery } from '../services/api';
import { METODOS, mensajeError, nombreMetodo, redondear, saldoDe } from '../utils/formato';
import type { Venta } from '../types';
import { Boton, campo } from './ui';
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
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-3">
      <p className="flex items-baseline justify-between gap-3 text-sm font-bold text-amber-800">
        {v.montoPagado ? 'Falta cobrar' : 'Pendiente de pago'} <span className="text-lg font-extrabold whitespace-nowrap">{m(saldo)}</span>
      </p>
      <label className="flex items-center gap-3">
        <span className="text-sm font-semibold text-slate-600 shrink-0">Pagó con</span>
        <select value={metodo} onChange={(e) => setMetodo(e.target.value)} className={campo}>
          {Object.entries(METODOS).map(([id, nombre]) => (
            <option key={id} value={id}>{nombre}</option>
          ))}
        </select>
      </label>
      {metodo === 'mixto' && (
        <div className="grid grid-cols-2 gap-2">
          {SIMPLES.map((k) => (
            <label key={k} className="text-sm font-medium text-slate-700">
              {nombreMetodo(k)}
              <input type="number" inputMode="decimal" min={0} step="0.10" placeholder="0.00" value={montos[k] || ''} onChange={(e) => setMontos({ ...montos, [k]: e.target.value })} className={`${campo} text-right`} />
            </label>
          ))}
          <p className={`col-span-2 text-sm font-semibold text-right ${falta === 0 ? 'text-emerald-700' : 'text-red-600'}`}>
            {falta === 0 ? 'Los montos cuadran' : falta > 0 ? `Falta ${m(falta)}` : `Sobra ${m(-falta)}`}
          </p>
        </div>
      )}
      <Boton variante="cobrar" onClick={marcar} disabled={isLoading || (metodo === 'mixto' && falta !== 0)} className="w-full">
        <CheckCircle2 size={18} /> {isLoading ? 'Guardando...' : 'Marcar como pagado'}
      </Boton>
    </div>
  );
}
