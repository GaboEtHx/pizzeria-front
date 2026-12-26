import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LogOut, Menu, X, type LucideIcon } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { loggedOut } from '../features/auth/authSlice';
import { api } from '../services/api';
import { borrarBorrador } from '../utils/borrador';
import { useBloquearScroll } from '../utils/pantalla';
import { ConectarTelegram } from './ConectarTelegram';
import { BotonTema } from './BotonTema';
import { BotonIcono } from './ui';

export interface TabDef {
  to: string;
  icon: LucideIcon;
  label: string;
  /** Nombre corto para la barra inferior */
  corto?: string;
  /** Va dentro de "Más" cuando la barra inferior no alcanza */
  secundario?: boolean;
}

const ROL: Record<string, string> = { admin: 'Administrador', jefe: 'Jefe', cajero: 'Cajero', mozo: 'Mozo' };
const FRANJA = 'h-1 w-full bg-gradient-to-r from-blue-600 via-amber-400 to-red-500 shrink-0';

export function Layout({ tabs, avisos, children }: { tabs: TabDef[]; avisos?: ReactNode; children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const dispatch = useAppDispatch();
  const { role, nombre, username } = useAppSelector((s) => s.auth);
  const { pathname } = useLocation();
  useBloquearScroll(menu);

  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    if (!menu) return;
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [menu]);

  const salir = () => {
    borrarBorrador(username);
    dispatch(loggedOut());
    dispatch(api.util.resetApiState()); // no dejar datos del usuario anterior en memoria
  };

  const barra = tabs.filter((t) => !t.secundario);
  const enMas = tabs.some((t) => t.secundario && pathname.startsWith(t.to));
  const marca = (
    <span className="flex items-center gap-2.5 min-w-0">
      <img src="/brand/logo-circular.png" alt="" className="w-9 h-9 rounded-full object-cover shrink-0" />
      <span className="font-extrabold text-slate-900 tracking-tight truncate">
        Pizzería <span className="text-blue-600">Gabriel</span>
      </span>
    </span>
  );
  const itemBarra = (activo: boolean) =>
    `flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
      activo ? 'text-blue-700' : 'text-slate-500'
    }`;
  const pildora = (activo: boolean) => `px-4 py-0.5 rounded-full transition-colors ${activo ? 'bg-blue-100' : ''}`;

  return (
    <div className="min-h-dvh">
      {/* Menú lateral (celular y tablet) */}
      <div
        className={`pc:hidden fixed inset-0 bg-slate-900/50 dark:bg-black/70 z-[55] transition-opacity ${menu ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setMenu(false)}
      />
      <aside
        {...(menu ? {} : ({ inert: '' } as object))} // React 18 aún no tipa `inert`; fuera de vista no debe recibir foco
        aria-label="Menú"
        className={`pc:hidden fixed inset-y-0 left-0 w-[min(20rem,85vw)] bg-elevado z-[56] transition-[transform,visibility] duration-200 flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${
          menu ? 'translate-x-0 shadow-2xl' : '-translate-x-full invisible'
        }`}
      >
        <div className={FRANJA} />
        <div className="flex items-center justify-between pl-4 pr-2 py-2.5 border-b border-slate-200">
          {marca}
          <BotonIcono label="Cerrar menú" onClick={() => setMenu(false)}>
            <X size={20} />
          </BotonIcono>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              onClick={() => setMenu(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 min-h-12 rounded-xl text-[15px] font-semibold transition-colors ${
                  isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-100'
                }`
              }
            >
              <t.icon size={20} className="shrink-0" />
              {t.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-bold text-sm text-slate-800 truncate">{nombre}</p>
            <p className="text-xs text-slate-500">{ROL[role || 'cajero']}</p>
          </div>
          <button onClick={salir} className="min-h-11 px-3 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 inline-flex items-center gap-2 shrink-0">
            <LogOut size={18} /> Cerrar sesión
          </button>
        </div>
      </aside>

      <header className="bg-white border-b border-slate-200 sticky bajo:static top-0 z-40 pt-[env(safe-area-inset-top)]">
        <div className={FRANJA} />
        <div className="max-w-screen-2xl mx-auto px-2 sm:px-4 pc:px-6 h-14 flex items-center gap-2 pc:gap-5">
          <BotonIcono label="Abrir menú" aria-expanded={menu} onClick={() => setMenu(true)} className="pc:hidden">
            <Menu size={22} />
          </BotonIcono>
          {marca}
          <nav className="hidden pc:flex gap-1 flex-1 justify-center">
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                className={({ isActive }) =>
                  `px-3 min-h-9 rounded-lg text-[13px] font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                    isActive ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                <t.icon size={16} className="shrink-0" />
                {t.corto || t.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto pc:ml-0 flex items-center sm:gap-1 min-w-0 shrink-0 sm:shrink">
            <span className="text-right leading-tight min-w-0 hidden sm:block">
              <span className="block text-[13px] font-semibold text-slate-700 truncate max-w-40">{nombre}</span>
              <span className="block text-xs text-slate-500">{ROL[role || 'cajero']}</span>
            </span>
            {avisos}
            <ConectarTelegram />
            <BotonTema />
            <BotonIcono label="Cerrar sesión" onClick={salir} className="hidden pc:inline-flex">
              <LogOut size={18} />
            </BotonIcono>
          </div>
        </div>
      </header>

      <main className="max-w-screen-2xl mx-auto px-4 pc:px-6 pt-4 sm:pt-5 pb-[calc(var(--barra)+1.25rem)]">{children}</main>

      {/* Barra inferior (celular y tablet) */}
      <nav
        aria-label="Secciones principales"
        className="pc:hidden fixed inset-x-0 bottom-0 z-40 bg-white border-t border-slate-200 h-[var(--barra)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex h-full max-w-xl mx-auto">
          {barra.map((t) => (
            <NavLink key={t.to} to={t.to} className={({ isActive }) => itemBarra(isActive)}>
              {({ isActive }) => (
                <>
                  <span className={pildora(isActive)}>
                    <t.icon size={21} />
                  </span>
                  <span className="truncate max-w-full px-0.5">{t.corto || t.label}</span>
                </>
              )}
            </NavLink>
          ))}
          {barra.length < tabs.length && (
            <button onClick={() => setMenu(true)} className={itemBarra(enMas)}>
              <span className={pildora(enMas)}>
                <Menu size={21} />
              </span>
              Más
            </button>
          )}
        </div>
      </nav>
    </div>
  );
}
