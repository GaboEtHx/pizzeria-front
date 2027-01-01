import { useEffect, useState } from 'react';
import { BarChart3, ClipboardList, Lock, Receipt, Settings, ShoppingBasket, UtensilsCrossed, Users, Wallet } from 'lucide-react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAppSelector } from './app/hooks';
import { ConfirmarProvider } from './components/Confirmar';
import { ToastProvider } from './components/Toast';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout, type TabDef } from './components/Layout';
import { AvisosMozo } from './components/AvisosMozo';
import { PedidosCaja } from './components/PedidosCaja';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import NuevaVentaPage from './pages/cajero/NuevaVentaPage';
import MisPedidosPage from './pages/mozo/MisPedidosPage';
import VentasPage from './pages/VentasPage';
import EstadisticasPage from './pages/EstadisticasPage';
import CierreCajaPage from './pages/CierreCajaPage';
import GastosPage from './pages/GastosPage';
import CategoriasProductosPage from './pages/admin/CategoriasProductosPage';
import UsuariosPage from './pages/admin/UsuariosPage';
import ConfigPage from './pages/admin/ConfigPage';
import { RUTA_LOGIN, rutaSinSesion } from './utils/acceso';
import { EVENTO_CARGA, leerBorrador } from './utils/borrador';

const VENTAS: TabDef = { to: '/ventas', icon: Receipt, label: 'Historial de ventas', corto: 'Ventas' };
const CIERRE: TabDef = { to: '/cierre', icon: Lock, label: 'Cierre de Caja', corto: 'Cierre' };
const ESTADISTICAS: TabDef = { to: '/estadisticas', icon: BarChart3, label: 'Estadísticas' };
const GASTOS: TabDef = { to: '/gastos', icon: Wallet, label: 'Gastos y compras', corto: 'Gastos' };

const TABS_CAJERO: TabDef[] = [{ to: '/nueva-venta', icon: ShoppingBasket, label: 'Nueva venta', corto: 'Vender' }, VENTAS];

const TABS_MOZO: TabDef[] = [
  { to: '/nueva-venta', icon: ShoppingBasket, label: 'Tomar pedido' },
  { to: '/pedidos', icon: ClipboardList, label: 'Mis pedidos' },
];

const TABS_JEFE: TabDef[] = [ESTADISTICAS, VENTAS, GASTOS, CIERRE];

const TABS_ADMIN: TabDef[] = [
  ESTADISTICAS,
  VENTAS,
  GASTOS,
  CIERRE,
  { to: '/categorias', icon: UtensilsCrossed, label: 'Categorías y productos', corto: 'Carta', secundario: true },
  { to: '/usuarios', icon: Users, label: 'Usuarios', secundario: true },
  { to: '/config', icon: Settings, label: 'Configuración', corto: 'Ajustes', secundario: true },
];

/** Se vuelve a montar cuando se carga un pedido guardado, para partir de sus datos. */
function Vender() {
  const [vez, setVez] = useState(0);
  useEffect(() => {
    const cargar = () => setVez((n) => n + 1);
    window.addEventListener(EVENTO_CARGA, cargar);
    return () => window.removeEventListener(EVENTO_CARGA, cargar);
  }, []);
  return <NuevaVentaPage key={vez} />;
}

/** Jefe y administrador no venden, pero pueden corregir una venta desde Ventas. */
function EditarVenta() {
  const username = useAppSelector((s) => s.auth.username);
  const [hay] = useState(() => !!leerBorrador(username).venta);
  return hay ? <Vender /> : <Navigate to="/ventas" replace />;
}

function Dashboard() {
  const role = useAppSelector((s) => s.auth.role);

  if (role === 'cajero') {
    return (
      <Layout tabs={TABS_CAJERO} avisos={<PedidosCaja />}>
        <Routes>
          <Route path="/nueva-venta" element={<Vender />} />
          <Route path="/ventas" element={<VentasPage />} />
          <Route path="*" element={<Navigate to="/nueva-venta" replace />} />
        </Routes>
      </Layout>
    );
  }

  if (role === 'mozo') {
    return (
      <Layout tabs={TABS_MOZO} avisos={<AvisosMozo />}>
        <Routes>
          <Route path="/nueva-venta" element={<Vender />} />
          <Route path="/pedidos" element={<MisPedidosPage />} />
          <Route path="*" element={<Navigate to="/nueva-venta" replace />} />
        </Routes>
      </Layout>
    );
  }

  if (role === 'jefe') {
    return (
      <Layout tabs={TABS_JEFE}>
        <Routes>
          <Route path="/estadisticas" element={<EstadisticasPage />} />
          <Route path="/nueva-venta" element={<EditarVenta />} />
          <Route path="/ventas" element={<VentasPage />} />
          <Route path="/cierre" element={<CierreCajaPage />} />
          <Route path="/gastos" element={<GastosPage />} />
          <Route path="*" element={<Navigate to="/estadisticas" replace />} />
        </Routes>
      </Layout>
    );
  }

  // admin
  return (
    <Layout tabs={TABS_ADMIN}>
      <Routes>
        <Route path="/estadisticas" element={<EstadisticasPage />} />
        <Route path="/nueva-venta" element={<EditarVenta />} />
        <Route path="/categorias" element={<CategoriasProductosPage />} />
        <Route path="/ventas" element={<VentasPage />} />
        <Route path="/cierre" element={<CierreCajaPage />} />
        <Route path="/gastos" element={<GastosPage />} />
        <Route path="/usuarios" element={<UsuariosPage />} />
        <Route path="/config" element={<ConfigPage />} />
        <Route path="*" element={<Navigate to="/estadisticas" replace />} />
      </Routes>
    </Layout>
  );
}

const HOME_BY_ROLE: Record<string, string> = {
  cajero: '/nueva-venta',
  mozo: '/nueva-venta',
  jefe: '/estadisticas',
  admin: '/estadisticas',
};

/** Ruta raíz: si ya hay sesión, va directo al panel; si no, muestra la landing pública. */
function RootRoute() {
  const { token, role } = useAppSelector((s) => s.auth);
  if (token) return <Navigate to={HOME_BY_ROLE[role || ''] || '/estadisticas'} replace />;
  // La app instalada no tiene barra de direcciones: en un equipo del personal abre el acceso
  if (matchMedia('(display-mode: standalone)').matches && rutaSinSesion() !== '/') return <Navigate to={RUTA_LOGIN} replace />;
  return <LandingPage />;
}

/** Dirección del acceso: con la sesión abierta entra directo (así abre la app instalada). */
function AccesoRoute() {
  const token = useAppSelector((s) => s.auth.token);
  return token ? <Navigate to="/" replace /> : <LoginPage />;
}

/** Al instalar como aplicación: desde la página pública abre la página; desde el login o el panel, el sistema. */
function useManifiesto() {
  const publica = useLocation().pathname === '/';
  useEffect(() => {
    document.querySelector('link[rel="manifest"]')?.setAttribute('href', publica ? '/manifest.webmanifest' : '/sistema.webmanifest');
  }, [publica]);
}

export default function App() {
  useManifiesto();
  return (
    <ToastProvider>
      <ConfirmarProvider>
        <Routes>
          <Route path="/" element={<RootRoute />} />
          <Route path={RUTA_LOGIN} element={<AccesoRoute />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/*" element={<Dashboard />} />
          </Route>
        </Routes>
      </ConfirmarProvider>
    </ToastProvider>
  );
}
