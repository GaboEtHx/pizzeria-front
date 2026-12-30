import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid, LabelList } from 'recharts';
import { Bike, Store } from 'lucide-react';
import { useGetConfigQuery, useGetVentasQuery } from '../services/api';
import { nombreMetodo, pagosDe } from '../utils/formato';
import { Cargando, IconoMetodo, Monto, Titulo, Vacio, tarjeta } from '../components/ui';
import { Dibujo } from '../components/Dibujo';
import { useOscuro } from '../utils/tema';

// Recharts no usa clases: sus colores se eligen aquí. En oscuro son más claros para que resalten.
const CLARO = {
  hoy: '#0052d9',
  otros: '#8fb4f5',
  ventana: '#ffffff',
  rejilla: '#e3eaf6',
  eje: '#586787',
  texto: '#102048',
  cursor: '#ecf1fa',
};
const OSCURO: typeof CLARO = {
  hoy: '#5b96ff',
  otros: '#34569c',
  ventana: '#1d2a4c',
  rejilla: '#2e3d61',
  eje: '#a0aecc',
  texto: '#f6f9ff',
  cursor: '#1f2c4e',
};

function startOf(period: 'hoy' | 'semana' | 'mes' | 'anio') {
  const d = new Date();
  if (period === 'hoy') {
    d.setHours(0, 0, 0, 0);
  } else if (period === 'semana') {
    d.setDate(d.getDate() - 7);
  } else if (period === 'mes') {
    d.setDate(d.getDate() - 30);
  } else {
    d.setFullYear(d.getFullYear() - 1);
  }
  return d;
}

export default function EstadisticasPage() {
  const { data: ventas = [], isLoading } = useGetVentasQuery();
  const { data: sistemaCfg } = useGetConfigQuery('sistema');
  const currency = sistemaCfg?.currency || 'S/';
  const c = useOscuro() ? OSCURO : CLARO;
  const ventana = {
    contentStyle: { background: c.ventana, border: `1px solid ${c.rejilla}`, borderRadius: 12 },
    labelStyle: { color: c.texto },
    itemStyle: { color: c.texto },
  };

  const stats = useMemo(() => {
    const now = new Date();
    const hoy = ventas.filter((v) => new Date(v.createdAt) >= startOf('hoy'));
    const semana = ventas.filter((v) => new Date(v.createdAt) >= startOf('semana'));
    const mes = ventas.filter((v) => new Date(v.createdAt) >= startOf('mes'));
    const anio = ventas.filter((v) => new Date(v.createdAt) >= startOf('anio'));

    const sum = (arr: typeof ventas) => arr.reduce((s, v) => s + v.total, 0);

    // Histograma últimos 7 días
    const dias: { label: string; total: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString('es-PE', { weekday: 'short' });
      const total = ventas
        .filter((v) => new Date(v.createdAt).toDateString() === d.toDateString())
        .reduce((s, v) => s + v.total, 0);
      dias.push({ label, total: Math.round(total * 100) / 100 });
    }

    // Top productos
    const porProducto: Record<string, { nombre: string; cantidad: number; total: number }> = {};
    for (const v of ventas) {
      for (const it of v.items) {
        if (!porProducto[it.productId]) porProducto[it.productId] = { nombre: it.producto, cantidad: 0, total: 0 };
        porProducto[it.productId].cantidad += it.cantidad;
        porProducto[it.productId].total += it.precio * it.cantidad;
      }
    }
    const topProductos = Object.values(porProducto)
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 5);

    // Delivery vs Local
    const deliveryCount = ventas.filter((v) => v.delivery).length;
    const localCount = ventas.length - deliveryCount;

    // Por método de pago
    const porMetodo: Record<string, number> = {};
    for (const v of ventas) for (const p of pagosDe(v)) porMetodo[p.metodo] = (porMetodo[p.metodo] || 0) + p.monto;

    return {
      hoy: { count: hoy.length, total: sum(hoy) },
      semana: { count: semana.length, total: sum(semana) },
      mes: { count: mes.length, total: sum(mes) },
      anio: { count: anio.length, total: sum(anio) },
      dias,
      topProductos,
      deliveryVsLocal: [
        { name: 'Delivery', value: deliveryCount },
        { name: 'Local', value: localCount },
      ],
      porMetodo: Object.entries(porMetodo).map(([id, value]) => ({ id, name: nombreMetodo(id), value: Math.round(value * 100) / 100 })),
    };
  }, [ventas]);

  if (isLoading) return <Cargando label="Calculando estadísticas..." />;

  const [delivery, local] = stats.deliveryVsLocal.map((x) => x.value);
  const pedidos = delivery + local;
  const cobrado = stats.porMetodo.reduce((t, x) => t + x.value, 0);
  const metodos = [...stats.porMetodo].sort((a, b) => b.value - a.value);
  const pct = (n: number, de: number) => (de ? Math.round((n / de) * 100) : 0);
  const nVentas = (n: number) => `${n} ${n === 1 ? 'venta' : 'ventas'}`;

  return (
    <div>
      <Titulo>Estadísticas</Titulo>

      {/* Hoy manda; los demás periodos son la referencia */}
      <div className="grid lg:grid-cols-[1.15fr_2fr] gap-3 mb-3">
        <div className="rounded-2xl bg-sol text-sobre-sol p-5">
          <p className="text-base font-extrabold">Vendido hoy</p>
          <Monto n={stats.hoy.total} moneda={currency} className="block text-[2.75rem] leading-none mt-2" />
          <p className="text-[15px] font-semibold mt-2">{nVentas(stats.hoy.count)}</p>
        </div>
        <div className={`${tarjeta} grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200`}>
          {[
            { label: 'Semana', data: stats.semana },
            { label: 'Mes', data: stats.mes },
            { label: 'Año', data: stats.anio },
          ].map(({ label, data }) => (
            <div key={label} className="px-5 py-3.5 sm:py-5 min-w-0 flex sm:block items-center justify-between gap-3">
              <p className="text-[15px] font-bold text-slate-600">{label}</p>
              <div className="text-right sm:text-left sm:mt-2">
                <Monto n={data.total} moneda={currency} className="block text-2xl leading-tight text-slate-900" />
                <p className="text-sm text-slate-600 mt-0.5">{nVentas(data.count)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className={`${tarjeta} p-5 min-w-0`}>
          <h3 className="text-base font-extrabold text-slate-900 mb-4">Ventas de los últimos 7 días</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={stats.dias} margin={{ top: 18, right: 4, bottom: 0, left: -12 }}>
              <CartesianGrid vertical={false} stroke={c.rejilla} />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 13, fontWeight: 600, fill: c.eje }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: c.eje }} />
              <Tooltip {...ventana} cursor={{ fill: c.cursor }} formatter={(v: number) => [`${currency} ${v.toFixed(2)}`, 'Total']} />
              <Bar dataKey="total" radius={[4, 4, 0, 0]} maxBarSize={44}>
                {stats.dias.map((_, i) => (
                  <Cell key={i} fill={i === stats.dias.length - 1 ? c.hoy : c.otros} />
                ))}
                {/* Solo hoy lleva su monto escrito; los demás salen al tocar la barra */}
                <LabelList
                  dataKey="total"
                  content={({ x, y, width, value, index }: any) =>
                    index === stats.dias.length - 1 && value > 0 ? (
                      <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={13} fontWeight={800} fill={c.texto}>
                        {Math.round(value)}
                      </text>
                    ) : null
                  }
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className={`${tarjeta} p-5 min-w-0`}>
          <h3 className="text-base font-extrabold text-slate-900 mb-3">Los 5 más vendidos</h3>
          {stats.topProductos.length === 0 ? (
            <Vacio>Aún no hay ventas registradas</Vacio>
          ) : (
            <ol className="space-y-2">
              {stats.topProductos.map((p) => (
                <li key={p.nombre} className="flex items-center gap-3">
                  <Dibujo nombre={p.nombre} />
                  <div className="flex-1 min-w-0">
                    <p className="flex justify-between gap-3 text-[15px] leading-snug">
                      <span className="font-bold text-slate-900">{p.nombre}</span>
                      <span className="font-extrabold text-slate-900 shrink-0">{p.cantidad} und.</span>
                    </p>
                    <div className="w-full bg-slate-100 rounded-full h-2 mt-1 overflow-hidden">
                      <div className="crece bg-marca h-full rounded-full" style={{ width: `${(p.cantidad / stats.topProductos[0].cantidad) * 100}%` }} />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className={`${tarjeta} p-5 min-w-0`}>
          <h3 className="text-base font-extrabold text-slate-900 mb-3">En el local y por delivery</h3>
          <div className="flex justify-between gap-4">
            <p className="flex items-center gap-2.5 text-[15px] font-bold text-slate-700">
              <span className="w-10 h-10 rounded-xl bg-marca text-white flex items-center justify-center shrink-0"><Store size={20} /></span>
              <span><span className="block text-xl font-extrabold leading-tight text-slate-900">{pct(local, pedidos)}%</span>Local, {local}</span>
            </p>
            <p className="flex items-center gap-2.5 text-[15px] font-bold text-slate-700 text-right">
              <span><span className="block text-xl font-extrabold leading-tight text-slate-900">{pct(delivery, pedidos)}%</span>Delivery, {delivery}</span>
              <span className="w-10 h-10 rounded-xl bg-sol text-sobre-sol flex items-center justify-center shrink-0"><Bike size={20} /></span>
            </p>
          </div>
          {pedidos > 0 && (
            <div aria-hidden="true" className="crece flex gap-0.5 h-5 mt-4">
              {local > 0 && <span className="bg-marca rounded-l-md last:rounded-r-md" style={{ flexGrow: local }} />}
              {delivery > 0 && <span className="bg-sol rounded-r-md first:rounded-l-md" style={{ flexGrow: delivery }} />}
            </div>
          )}
        </div>

        <div className={`${tarjeta} p-5 min-w-0`}>
          <h3 className="text-base font-extrabold text-slate-900 mb-3">Cómo pagan los clientes</h3>
          {metodos.length === 0 ? (
            <Vacio>Aún no hay ventas registradas</Vacio>
          ) : (
            <ul className="space-y-2.5">
              {metodos.map((x) => (
                <li key={x.id} className="flex items-center gap-3">
                  <IconoMetodo id={x.id} className="w-9 h-9" />
                  <div className="flex-1 min-w-0">
                    <p className="flex justify-between gap-3 text-[15px] leading-snug">
                      <span className="font-bold text-slate-900">{x.name}</span>
                      <span className="text-slate-600"><span className="font-extrabold text-slate-900">{currency} {x.value.toFixed(2)}</span> ({pct(x.value, cobrado)}%)</span>
                    </p>
                    <div className="w-full bg-slate-100 rounded-full h-2 mt-1 overflow-hidden">
                      <div className="crece bg-marca h-full rounded-full" style={{ width: `${(x.value / metodos[0].value) * 100}%` }} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
