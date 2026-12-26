import { useEffect, useState } from 'react';
import { useCerrarJornadaMutation, useGetConfigQuery, useGetJornadaQuery, useGetJornadasQuery, useGetPedidosPendientesQuery, useReabrirJornadaMutation } from '../services/api';
import { useAppSelector } from '../app/hooks';
import { Boton, Titulo, Vacio, campo as campoCls, etiqueta, tarjeta } from '../components/ui';
import { ControlStock } from '../components/ControlStock';
import { useCabeTabla } from '../utils/pantalla';
import { Spinner } from '../components/Modal';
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
    <div className="space-y-5">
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
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
          {mensajeError(error)}{' '}
          <button onClick={refetch} className="underline font-semibold">
            Reintentar
          </button>
        </div>
      ) : !currentData ? (
        <Spinner label="Calculando el día..." />
      ) : (
        <Dia key={fecha} dia={currentData} m={m} />
      )}

      <div className={`${tarjeta} p-4`}>
        <h3 className="font-bold text-slate-800 mb-3">Cierres anteriores</h3>
        {cierres.length === 0 ? (
          <Vacio>Todavía no hay cierres guardados</Vacio>
        ) : !cabeTabla ? (
          <ul className="divide-y divide-slate-100 -mx-4 -mb-2">
            {cierres.map((j) => (
              <li key={j.fecha}>
                <button onClick={() => verDia(j.fecha)} className="w-full text-left px-4 py-3 active:bg-realce">
                  <span className="flex justify-between gap-3 text-sm">
                    <span className="font-bold text-slate-800">{fechaCorta(j.fecha)}</span>
                    <Diferencia n={j.datos!.diferencia} m={m} />
                  </span>
                  <span className="flex justify-between gap-3 text-[13px] text-slate-500 mt-0.5">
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
                <tr className="text-xs text-slate-500 border-b border-slate-200">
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
                      <button className="font-semibold text-blue-700">{fechaCorta(j.fecha)}</button>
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
  if (n === 0) return <span className="font-bold text-emerald-700">Cuadra</span>;
  return <span className={`font-bold ${n < 0 ? 'text-red-600' : 'text-amber-600'}`}>{n < 0 ? `Falta ${m(-n)}` : `Sobra ${m(n)}`}</span>;
}

function Fila({ k, children, fuerte }: { k: string; children: React.ReactNode; fuerte?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 py-1.5 text-sm ${fuerte ? 'font-bold text-slate-800 border-t border-slate-200 mt-1 pt-2.5' : 'text-slate-600'}`}>
      <span>{k}</span>
      <span className="whitespace-nowrap">{children}</span>
    </div>
  );
}

function Dia({ dia, m }: { dia: JornadaDia; m: (n: number) => string }) {
  const { fecha, jornada } = dia;
  const { role } = useAppSelector((s) => s.auth);
  const [cerrar, { isLoading: cerrando }] = useCerrarJornadaMutation();
  const [reabrir, { isLoading: reabriendo }] = useReabrirJornadaMutation();
  const toast = useToast();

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
    if (!confirm(`¿Cerrar la caja del ${fechaCorta(fecha)}? No se podrán registrar ni eliminar ventas o gastos de ese día.`)) return;
    try {
      await cerrar({ fecha, data: { fondoInicial: Number(fondo) || 0, gastosEfectivo, efectivoContado: Number(contado), observaciones: obs } }).unwrap();
      toast('✅ Caja cerrada');
    } catch (e) {
      toast(mensajeError(e), 'err');
    }
  };
  const onReabrir = async () => {
    if (!confirm(`¿Reabrir la caja del ${fechaCorta(fecha)}? Tendrás que volver a cerrarla.${fecha < fechaLima() ? ' Si corriges masas o gaseosas, reabre y cierra también los días siguientes para que se actualicen.' : ''}`)) return;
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
      {ayuda && <p className="text-xs text-slate-500 mt-1">{ayuda}</p>}
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
      <div className={`${tarjeta} p-4`}>
        <h3 className="font-bold text-slate-800 mb-2">Movimiento del {fechaCorta(fecha)}</h3>
        {Object.entries(r.porMetodo).map(([k, v]) => (
          <Fila key={k} k={nombreMetodo(k)}>
            {m(v)}
          </Fila>
        ))}
        <Fila k={`Total vendido (${r.cantidadVentas} ventas)`} fuerte>
          {m(r.totalVentas)}
        </Fila>
        {!!r.totalPendiente && <Fila k={`De eso, sin cobrar todavía (${r.cantidadPendientes})`}>{m(r.totalPendiente)}</Fila>}
        {!!r.totalDelivery && <Fila k="De eso, cobrado por delivery">{m(r.totalDelivery)}</Fila>}
        <Fila k={`Gastos registrados (${r.cantidadGastos})`}>{m(r.totalGastos)}</Fila>
        <Fila k="Ventas menos gastos" fuerte>
          {m(redondear(r.totalVentas - r.totalGastos))}
        </Fila>
      </div>

      <div className={`${tarjeta} p-4`}>
        {cerrada && datos ? (
          <>
            <h3 className="font-bold text-slate-800 mb-1">Caja cerrada</h3>
            <p className="text-xs text-slate-500 mb-2">
              Por {datos.cerradoPor}, {fechaHora(jornada!.finalizadoAt!)}
            </p>
            <Fila k="Fondo inicial">{m(datos.fondoInicial)}</Fila>
            <Fila k="Ventas en efectivo">{m(datos.porMetodo.efectivo || 0)}</Fila>
            <Fila k="Gastos pagados de la caja">− {m(datos.gastosEfectivo)}</Fila>
            <Fila k="Debía haber" fuerte>
              {m(datos.efectivoEsperado)}
            </Fila>
            <Fila k="Se contó">{m(datos.efectivoContado)}</Fila>
            <Fila k="Resultado" fuerte>
              <Diferencia n={datos.diferencia} m={m} />
            </Fila>
            {datos.observaciones && <p className="text-sm text-slate-600 bg-slate-50 rounded-xl p-3 mt-3 whitespace-pre-wrap">{datos.observaciones}</p>}
            <Boton variante="secundario" onClick={onReabrir} disabled={reabriendo} className="mt-4 w-full sm:w-auto">
              Reabrir caja
            </Boton>
          </>
        ) : role !== 'jefe' ? (
          <>
            <h3 className="font-bold text-slate-800 mb-1">Caja abierta</h3>
            <p className="text-sm text-slate-600">Solo el jefe puede contar el efectivo y cerrar la caja.</p>
          </>
        ) : (
          <div className="space-y-3">
            <h3 className="font-bold text-slate-800">Contar el efectivo</h3>
            {jornada?.reabiertoPor && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">Reabierta por {jornada.reabiertoPor}. Falta volver a cerrarla.</p>
            )}
            {campo('fondo', 'Fondo inicial', fondo, setFondo, 'Efectivo con el que se abrió la caja')}
            {campo(
              'gastos',
              'Gastos pagados con efectivo de la caja',
              gastosTxt ?? String(dia.resumen.totalGastos),
              setGastosTxt,
              excede ? undefined : 'Cámbialo si algún gasto se pagó por otro medio',
            )}
            {excede && <p className="text-xs text-red-600">No puede superar los gastos registrados: {m(dia.resumen.totalGastos)}</p>}
            {campo('contado', 'Efectivo contado', contado, setContado)}
            <Fila k="Debe haber" fuerte>
              {m(esperado)}
            </Fila>
            {contado !== '' && (
              <Fila k="Resultado">
                <Diferencia n={redondear(Number(contado) - esperado)} m={m} />
              </Fila>
            )}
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
              <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                {dia.resumen.cantidadPendientes === 1 ? 'Hay 1 venta pendiente' : `Hay ${dia.resumen.cantidadPendientes} ventas pendientes`} de pago por {m(dia.resumen.totalPendiente)}. Ya están sumadas en lo vendido: si son en efectivo y no las cobras, la caja mostrará que falta. Márcalas como pagadas en Ventas.
              </p>
            )}
            {porAceptar.length > 0 && fecha === fechaLima() && (
              <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                {porAceptar.length === 1 ? 'Hay 1 pedido de mozo' : `Hay ${porAceptar.length} pedidos de mozos`} sin aceptar en caja. Si cierras ahora, no contará en el día.
              </p>
            )}
            {sinGuardar && <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">Antes de cerrar, guarda {sinGuardar}.</p>}
            <Boton onClick={onCerrar} disabled={cerrando || contado === '' || excede || !!sinGuardar} className="w-full min-h-12">
              {cerrando ? 'Cerrando...' : 'Cerrar caja'}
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
