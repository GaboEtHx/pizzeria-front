import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid, Legend } from 'recharts';
import { useGetConfigQuery, useGetVentasQuery } from '../services/api';
import { nombreMetodo, pagosDe } from '../utils/formato';
import { Titulo, tarjeta } from '../components/ui';
import { Spinner } from '../components/Modal';
import { useOscuro } from '../utils/tema';

// Recharts no usa clases: sus colores se eligen aquí. En oscuro son más claros para que resalten.
const CLARO = {
  series: ['#1d4ed8', '#d97706', '#dc2626', '#059669', '#7c3aed'],
  fondo: '#ffffff',
  ventana: '#ffffff',
  rejilla: '#f1f5f9',
  eje: '#64748b',
  texto: '#1e293b',
  cursor: '#f1f5f9',
};
const OSCURO: typeof CLARO = {
  series: ['#60a5fa', '#fbbf24', '#f87171', '#34d399', '#a78bfa'],
  fondo: '#172033',
  ventana: '#1d2840',
  rejilla: '#2d3a55',
  eje: '#a0aec4',
  texto: '#e4eaf2',
  cursor: '#202b43',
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
      porMetodo: Object.entries(porMetodo).map(([name, value]) => ({ name: nombreMetodo(name), value: Math.round(value * 100) / 100 })),
    };
  }, [ventas]);

  if (isLoading) return <Spinner label="Calculando estadísticas..." />;

  const Card = ({ label, data }: { label: string; data: { count: number; total: number } }) => (
    <div className={`${tarjeta} p-4 min-w-0`}>
      <p className="text-sm font-semibold text-slate-500 mb-1">{label}</p>
      <p className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight break-words">
        {currency} {data.total.toFixed(2)}
      </p>
      <p className="text-xs text-slate-500 mt-1">{data.count} {data.count === 1 ? 'venta' : 'ventas'}</p>
    </div>
  );

  return (
    <div>
      <Titulo>Estadísticas</Titulo>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-5">
        <Card label="Hoy" data={stats.hoy} />
        <Card label="Semana" data={stats.semana} />
        <Card label="Mes" data={stats.mes} />
        <Card label="Año" data={stats.anio} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <div className={`${tarjeta} p-4 min-w-0`}>
          <h3 className="font-bold text-slate-800 mb-4">Ventas últimos 7 días</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={stats.dias} margin={{ top: 4, right: 4, bottom: 0, left: -12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={c.rejilla} />
              <XAxis dataKey="label" stroke={c.eje} tick={{ fontSize: 12, fill: c.eje }} />
              <YAxis stroke={c.eje} tick={{ fontSize: 12, fill: c.eje }} />
              <Tooltip {...ventana} cursor={{ fill: c.cursor }} formatter={(v: number) => [`${currency} ${v.toFixed(2)}`, 'Total']} />
              <Bar dataKey="total" fill={c.series[0]} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className={`${tarjeta} p-4 min-w-0`}>
          <h3 className="font-bold text-slate-800 mb-4">Top 5 productos más vendidos</h3>
          {stats.topProductos.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">Aún no hay ventas registradas</p>
          ) : (
            <div className="space-y-2.5">
              {stats.topProductos.map((p, i) => (
                <div key={p.nombre} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-700 leading-snug">{p.nombre}</p>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1">
                      <div
                        className="bg-blue-600 h-1.5 rounded-full"
                        style={{ width: `${(p.cantidad / stats.topProductos[0].cantidad) * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-xs font-bold text-slate-500 shrink-0">{p.cantidad} und.</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`${tarjeta} p-4 min-w-0`}>
          <h3 className="font-bold text-slate-800 mb-4">Delivery vs. Local</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={stats.deliveryVsLocal} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} stroke={c.fondo} label>
                {stats.deliveryVsLocal.map((_, i) => (
                  <Cell key={i} fill={c.series[i % c.series.length]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip {...ventana} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className={`${tarjeta} p-4 min-w-0`}>
          <h3 className="font-bold text-slate-800 mb-4">Distribución por método de pago</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={stats.porMetodo} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} stroke={c.fondo} label>
                {stats.porMetodo.map((_, i) => (
                  <Cell key={i} fill={c.series[i % c.series.length]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip {...ventana} formatter={(v: number) => `${currency} ${v.toFixed(2)}`} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
