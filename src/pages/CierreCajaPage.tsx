import { useEffect, useState } from 'react';
import { Bike, Clock3, Equal, Lock, LockKeyholeOpen, Minus, Plus, TriangleAlert, WifiOff } from 'lucide-react';
import { useCerrarJornadaMutation, useGetConfigQuery, useGetJornadaQuery, useGetJornadasQuery, useGetPedidosPendientesQuery, useReabrirJornadaMutation } from '../services/api';
import { useAppSelector } from '../app/hooks';
import { Aviso, Boton, Cargando, IconoMetodo, Monto, Titulo, Vacio, campo as campoCls, etiqueta, tarjeta } from '../components/ui';
import { ControlStock } from '../components/ControlStock';
import { useCabeTabla } from '../utils/pantalla';
import { useConfirmar } from '../components/Confirmar';
import { useToast } from '../components/Toast';
import { fechaCorta, fechaHora, fechaLima, mensajeError, nombreMetodo, redondear } from '../utils/formato';
import type { DatosCierre, JornadaDia } from '../types';

export default function CierreCajaPage() {
  const [fecha, setFecha] = useState(fechaLima());
  const { currentData, isError, error, refetch } = useGetJornadaQuery(fecha, { refetchOnMountOrArgChange: true, pollingInterval: 30_000 });
  const { data: historial = [] } = useGetJornadasQuery();
  const { data: sistema } = useGetConfigQuery('sistema');
  const m = (n: number) => `${sistema?.currency || 'S/'} ${n.toFixed(2)}`;
  const cabeTabla = useCabeTabla();
  const verDia = (f: string) => {
    setFecha(f);
    window.scrollTo(0, 0);
  };
  const cierres = historial.filter((j) => j.estado === 'finalizada' && j.datos).slice(0, 30);

  return (
    <div className="space-y-3">
      <Titulo
        acciones={
          <input
            type="date"
            aria-label="Día a cerrar"
            value={fecha}
            max={fechaLima()}
            onChange={(e) => e.target.value && setFecha(e.target.value)}
            className={`${campoCls} sm:w-auto`}
          />
        }
      >
        Cierre de caja
      </Titulo>

      {isError ? (
        <Aviso tono="rojo" icono={WifiOff}>
          {mensajeError(error)}{' '}
          <button onClick={refetch} className="underline font-semibold">
            Reintentar
          </button>
        </Aviso>
      ) : !currentData ? (
        <Cargando label="Calculando el día..." />
      ) : (
        <Dia key={fecha} dia={currentData} m={m} />
      )}

      <div className={`${tarjeta} p-5`}>
        <h3 className="text-base font-extrabold text-slate-900 mb-2">Cierres anteriores</h3>
        {cierres.length === 0 ? (
          <Vacio>Todavía no hay cierres guardados</Vacio>
        ) : !cabeTabla ? (
          <ul className="divide-y divide-slate-100 -mx-5 -mb-2">
            {cierres.map((j) => (
              <li key={j.fecha}>
                <button onClick={() => verDia(j.fecha)} className="w-full text-left px-5 py-3 active:bg-realce">
                  <span className="flex justify-between gap-3 text-sm">
                    <span className="font-bold text-slate-800">{fechaCorta(j.fecha)}</span>
                    <Diferencia n={j.datos!.diferencia} m={m} />
                  </span>
                  <span className="flex justify-between gap-3 text-[13px] text-slate-600 mt-0.5">
                    <span>
                      Ventas {m(j.datos!.totalVentas)}, gastos {m(j.datos!.totalGastos)}
                    </span>
                    <span className="truncate">{j.datos!.cerradoPor}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[13px] text-slate-600 border-b border-slate-200">
                  <th className="text-left py-2 pr-3">Día</th>
                  <th className="text-left py-2 pr-3">Cerró</th>
                  <th className="text-right py-2 pr-3">Ventas</th>
                  <th className="text-right py-2 pr-3">Gastos</th>
                  <th className="text-right py-2">Diferencia</th>
                </tr>
              </thead>
              <tbody>
                {cierres.map((j) => (
                  <tr key={j.fecha} onClick={() => verDia(j.fecha)} className="border-b border-slate-100 last:border-0 hover:bg-realce cursor-pointer">
                    <td className="py-2 pr-3">
                      <button className="font-bold text-marca-texto min-h-9">{fechaCorta(j.fecha)}</button>
                    </td>
                    <td className="py-2 pr-3 text-slate-600">{j.datos!.cerradoPor}</td>
                    <td className="py-2 pr-3 text-right whitespace-nowrap">{m(j.datos!.totalVentas)}</td>
                    <td className="py-2 pr-3 text-right whitespace-nowrap">{m(j.datos!.totalGastos)}</td>
                    <td className="py-2 text-right whitespace-nowrap">
                      <Diferencia n={j.datos!.diferencia} m={m} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Diferencia({ n, m }: { n: number; m: (n: number) => string }) {
  if (n === 0) return <span className="font-bold text-albahaca-texto">Cuadra</span>;
  return <span className={`font-bold ${n < 0 ? 'text-red-600' : 'text-amber-600'}`}>{n < 0 ? `Falta ${m(-n)}` : `Sobra ${m(n)}`}</span>;
}

function Fila({ k, children, fuerte, icono }: { k: string; children: React.ReactNode; fuerte?: boolean; icono?: React.ReactNode }) {
  return (
    <div className={`flex items-center justify-between gap-3 py-1.5 text-[15px] ${fuerte ? 'font-extrabold text-slate-900 border-t border-slate-200 mt-1.5 pt-3' : 'font-medium text-slate-700'}`}>
      <span className="flex items-center gap-2.5 min-w-0">{icono}{k}</span>
      <span className="whitespace-nowrap font-bold text-slate-900">{children}</span>
    </div>
  );
}

/** Una parte de la cuenta del efectivo, con su signo. */
const Signo = ({ de: Icono }: { de: typeof Plus }) => (
  <span aria-hidden="true" className="w-7 h-7 rounded-full bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
    <Icono size={16} strokeWidth={3} />
  </span>
);

/** El resultado en grande: verde si cuadra, rojo si falta, amarillo si sobra. */
function Resultado({ n, m }: { n: number; m: (n: number) => string }) {
  const [texto, clase] = n === 0 ? ['La caja cuadra', 'bg-albahaca text-white'] : n < 0 ? [`Falta ${m(-n)}`, 'bg-red-600 text-white'] : [`Sobra ${m(n)}`, 'bg-sol text-sobre-sol'];
  return (
    <p key={texto} role="status" className={`${n === 0 ? 'sello' : 'entra'} rounded-2xl px-4 py-3.5 text-center font-titular text-2xl ${clase}`}>
      {texto}
    </p>
  );
}

function Dia({ dia, m }: { dia: JornadaDia; m: (n: number) => string }) {
  const { fecha, jornada } = dia;
  const { role } = useAppSelector((s) => s.auth);
  const [cerrar, { isLoading: cerrando }] = useCerrarJornadaMutation();
  const [reabrir, { isLoading: reabriendo }] = useReabrirJornadaMutation();
  const toast = useToast();
  const confirmar = useConfirmar();

  const moneda = m(0).slice(0, -5); // sin el " 0.00"
  const cerrada = jornada?.estado === 'finalizada';
  const { data: porAceptar = [] } = useGetPedidosPendientesQuery(undefined, { pollingInterval: 15_000, skip: cerrada || fecha !== fechaLima() });
  const datos = jornada?.datos as DatosCierre | undefined;
  const r = cerrada && datos ? datos : dia.resumen;

  const stock = cerrada ? datos?.stock : dia.stock;
  const [masasSinGuardar, setMasasSinGuardar] = useState(false);
  const [gaseosasSinGuardar, setGaseosasSinGuardar] = useState(false);
  const sinGuardar = [masasSinGuardar && 'las masas', gaseosasSinGuardar && 'las gaseosas'].filter(Boolean).join(' y ');

  const [fondo, setFondo] = useState(datos ? String(datos.fondoInicial) : '');
  const [gastosTxt, setGastosTxt] = useState<string | null>(null); // null = todos los gastos del día
  const [contado, setContado] = useState('');
  const [obs, setObs] = useState(datos?.observaciones || '');
  useEffect(() => {
    if (cerrada) {
      setContado('');
      setGastosTxt(null);
    }
  }, [cerrada]);

  const gastosEfectivo = gastosTxt === null ? dia.resumen.totalGastos : Number(gastosTxt) || 0;
  const esperado = redondear((Number(fondo) || 0) + (r.porMetodo.efectivo || 0) - gastosEfectivo);
  const excede = gastosEfectivo > dia.resumen.totalGastos;

  const onCerrar = async () => {
    if (!(await confirmar(`¿Cerrar la caja del ${fechaCorta(fecha)}? No se podrán registrar ni eliminar ventas o gastos de ese día.`, { si: 'Cerrar caja' }))) return;
    try {
      await cerrar({ fecha, data: { fondoInicial: Number(fondo) || 0, gastosEfectivo, efectivoContado: Number(contado), observaciones: obs } }).unwrap();
      toast('✅ Caja cerrada');
    } catch (e) {
      toast(mensajeError(e), 'err');
    }
  };
  const onReabrir = async () => {
    if (!(await confirmar(`¿Reabrir la caja del ${fechaCorta(fecha)}? Tendrás que volver a cerrarla.${fecha < fechaLima() ? ' Si corriges masas o gaseosas, reabre y cierra también los días siguientes para que se actualicen.' : ''}`, { si: 'Reabrir caja' }))) return;
    try {
      await reabrir(fecha).unwrap();
      toast('Caja reabierta');
    } catch (e) {
      toast(mensajeError(e), 'err');
    }
  };

  const campo = (id: string, label: string, valor: string, set: (v: string) => void, ayuda?: string) => (
    <div>
      <label htmlFor={id} className={etiqueta}>
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        value={valor}
        placeholder="0.00"
        onChange={(e) => set(e.target.value)}
        className={campoCls}
      />
      {ayuda && <p className="text-[13px] text-slate-600 mt-1">{ayuda}</p>}
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
      <div className={`${tarjeta} p-5`}>
        <h3 className="text-base font-extrabold text-slate-900">Movimiento del {fechaCorta(fecha)}</h3>
        <Monto n={r.totalVentas} moneda={moneda} className="block text-[2.4rem] leading-none text-slate-900 mt-3" />
        <p className="text-sm font-semibold text-slate-600 mt-1 mb-3">Total vendido ({r.cantidadVentas} ventas)</p>
        {Object.entries(r.porMetodo).map(([k, v]) => (
          <Fila key={k} k={nombreMetodo(k)} icono={<IconoMetodo id={k} />}>
            {m(v)}
          </Fila>
        ))}
        {!!r.totalPendiente && <Fila k={`De eso, sin cobrar todavía (${r.cantidadPendientes})`} icono={<Clock3 size={18} className="text-amber-700 mx-1.5" />}>{m(r.totalPendiente)}</Fila>}
        {!!r.totalDelivery && <Fila k="De eso, cobrado por delivery" icono={<Bike size={18} className="mx-1.5" />}>{m(r.totalDelivery)}</Fila>}
        <Fila k={`Gastos registrados (${r.cantidadGastos})`} fuerte>
          <span className="text-red-600">− {m(r.totalGastos)}</span>
        </Fila>
        <Fila k="Ventas menos gastos" fuerte>
          {m(redondear(r.totalVentas - r.totalGastos))}
        </Fila>
      </div>

      <div className={`${tarjeta} p-5 pc:row-span-2`}>
        {cerrada && datos ? (
          <>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2"><Lock size={18} /> Caja cerrada</h3>
            <p className="text-[13px] text-slate-600 mb-3 mt-0.5">
              Por {datos.cerradoPor}, {fechaHora(jornada!.finalizadoAt!)}
            </p>
            <Resultado n={datos.diferencia} m={m} />
            <div className="mt-3">
              <Fila k="Fondo inicial" icono={<Signo de={Plus} />}>{m(datos.fondoInicial)}</Fila>
              <Fila k="Ventas en efectivo" icono={<Signo de={Plus} />}>{m(datos.porMetodo.efectivo || 0)}</Fila>
              <Fila k="Gastos pagados de la caja" icono={<Signo de={Minus} />}>{m(datos.gastosEfectivo)}</Fila>
              <Fila k="Debía haber" icono={<Signo de={Equal} />} fuerte>
                {m(datos.efectivoEsperado)}
              </Fila>
              <Fila k="Se contó">{m(datos.efectivoContado)}</Fila>
            </div>
            {datos.observaciones && <p className="text-sm text-slate-700 bg-slate-100 rounded-xl p-3 mt-3 whitespace-pre-wrap">{datos.observaciones}</p>}
            <Boton variante="secundario" onClick={onReabrir} disabled={reabriendo} className="mt-4 w-full sm:w-auto">
              <LockKeyholeOpen size={18} /> Reabrir caja
            </Boton>
          </>
        ) : role !== 'jefe' ? (
          <Vacio icono={LockKeyholeOpen}>
            <span className="block text-lg font-extrabold text-slate-900">Caja abierta</span>
            Solo el jefe puede contar el efectivo y cerrar la caja.
          </Vacio>
        ) : (
          <div className="space-y-3">
            <h3 className="text-base font-extrabold text-slate-900">Contar el efectivo</h3>
            {jornada?.reabiertoPor && (
              <Aviso icono={LockKeyholeOpen}>Reabierta por {jornada.reabiertoPor}. Falta volver a cerrarla.</Aviso>
            )}
            {campo('fondo', 'Fondo inicial', fondo, setFondo, 'Efectivo con el que se abrió la caja')}
            {campo(
              'gastos',
              'Gastos pagados con efectivo de la caja',
              gastosTxt ?? String(dia.resumen.totalGastos),
              setGastosTxt,
              excede ? undefined : 'Cámbialo si algún gasto se pagó por otro medio',
            )}
            {excede && <p className="text-sm font-semibold text-red-600">No puede superar los gastos registrados: {m(dia.resumen.totalGastos)}</p>}
            <div className="bg-slate-100 rounded-2xl px-4 py-2.5">
              <Fila k="Fondo inicial" icono={<Signo de={Plus} />}>{m(Number(fondo) || 0)}</Fila>
              <Fila k="Ventas en efectivo" icono={<Signo de={Plus} />}>{m(r.porMetodo.efectivo || 0)}</Fila>
              <Fila k="Gastos de la caja" icono={<Signo de={Minus} />}>{m(gastosEfectivo)}</Fila>
              <Fila k="Debe haber" icono={<Signo de={Equal} />} fuerte>
                <Monto n={esperado} moneda={moneda} className="text-2xl" />
              </Fila>
            </div>
            {campo('contado', 'Efectivo contado', contado, setContado)}
            {contado !== '' && <Resultado n={redondear(Number(contado) - esperado)} m={m} />}
            <textarea
              aria-label="Observaciones"
              value={obs}
              maxLength={500}
              onChange={(e) => setObs(e.target.value)}
              rows={2}
              placeholder="Observaciones (opcional)"
              className={campoCls}
            />
            {!!dia.resumen.totalPendiente && (
              <Aviso icono={TriangleAlert}>
                {dia.resumen.cantidadPendientes === 1 ? 'Hay 1 venta pendiente' : `Hay ${dia.resumen.cantidadPendientes} ventas pendientes`} de pago por {m(dia.resumen.totalPendiente)}. Ya están sumadas en lo vendido: si son en efectivo y no las cobras, la caja mostrará que falta. Márcalas como pagadas en Ventas.
              </Aviso>
            )}
            {porAceptar.length > 0 && fecha === fechaLima() && (
              <Aviso icono={TriangleAlert}>
                {porAceptar.length === 1 ? 'Hay 1 pedido de mozo' : `Hay ${porAceptar.length} pedidos de mozos`} sin aceptar en caja. Si cierras ahora, no contará en el día.
              </Aviso>
            )}
            {sinGuardar && <Aviso icono={TriangleAlert}>Antes de cerrar, guarda {sinGuardar}.</Aviso>}
            <Boton onClick={onCerrar} disabled={cerrando || contado === '' || excede || !!sinGuardar} className="ancho w-full min-h-[3.25rem] !text-[17px]">
              <Lock size={19} /> {cerrando ? 'Cerrando...' : 'Cerrar caja'}
            </Boton>
          </div>
        )}
      </div>

      {stock && (
        <>
          <ControlStock tipo="masas" fecha={fecha} filas={stock.masas} cerrada={cerrada} onPendiente={setMasasSinGuardar} />
          <ControlStock tipo="gaseosas" fecha={fecha} filas={stock.gaseosas} cerrada={cerrada} onPendiente={setGaseosasSinGuardar} />
        </>
      )}
    </div>
  );
}
