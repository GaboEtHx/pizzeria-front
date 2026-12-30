import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LogOut, Menu, X, type LucideIcon } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { loggedOut } from '../features/auth/authSlice';
import { api } from '../services/api';
import { borrarBorrador } from '../utils/borrador';
import { useBloquearScroll } from '../utils/pantalla';
import { useModoSistema } from '../utils/sistema';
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

export function Layout({ tabs, avisos, children }: { tabs: TabDef[]; avisos?: ReactNode; children: ReactNode }) {
  useModoSistema();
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
  const itemBarra = (activo: boolean) =>
    `tocable flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 text-xs font-bold ${activo ? 'text-marca-texto' : 'text-slate-600'}`;
  const pildora = (activo: boolean) => `px-5 py-1 rounded-full transition-colors ${activo ? 'salta bg-sol text-sobre-sol' : ''}`;

  return (
    <div className="min-h-dvh pc:pl-24">
      {/* Menú lateral (celular y tablet) */}
      <div
        className={`pc:hidden fixed inset-0 bg-[#0a1838]/60 dark:bg-black/70 z-[55] transition-opacity ${menu ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setMenu(false)}
      />
      <aside
        {...(menu ? {} : ({ inert: '' } as object))} // React 18 aún no tipa `inert`; fuera de vista no debe recibir foco
        aria-label="Menú"
        className={`pc:hidden fixed inset-y-0 left-0 w-[min(20rem,85vw)] bg-elevado z-[56] transition-[transform,visibility] duration-200 flex flex-col pb-[env(safe-area-inset-bottom)] ${
          menu ? 'translate-x-0 shadow-2xl' : '-translate-x-full invisible'
        }`}
      >
        <div className="riel bg-riel text-white pt-[env(safe-area-inset-top)]">
          <div className="flex items-start justify-between pl-5 pr-2 pt-4 pb-5">
            <div className="min-w-0">
              <img src="/brand/logo-g.png" alt="" className="w-14 mb-3" />
              <p className="font-titular text-xl leading-tight truncate">{nombre}</p>
              <p className="text-sm font-semibold opacity-90">{ROL[role || 'cajero']}</p>
            </div>
            <BotonIcono label="Cerrar menú" onClick={() => setMenu(false)}>
              <X size={22} />
            </BotonIcono>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              onClick={() => setMenu(false)}
              className={({ isActive }) =>
                `tocable flex items-center gap-3.5 px-3.5 min-h-[3.25rem] rounded-xl text-base font-bold ${
                  isActive ? 'bg-sol text-sobre-sol' : 'text-slate-800 hover:bg-slate-100'
                }`
              }
            >
              <t.icon size={22} className="shrink-0" />
              {t.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-200">
          <button onClick={salir} className="w-full min-h-12 px-3.5 rounded-xl text-base font-bold text-red-600 hover:bg-red-50 inline-flex items-center gap-3.5">
            <LogOut size={22} /> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Barra arriba en celular y tablet; columna a la izquierda en PC */}
      <header className="riel bg-riel text-white sticky bajo:static top-0 z-40 pt-[env(safe-area-inset-top)] pc:fixed pc:inset-y-0 pc:left-0 pc:w-24 pc:pt-0">
        <div className="px-1.5 sm:px-3 h-14 flex items-center gap-1 pc:h-full pc:flex-col pc:px-2 pc:py-3 pc:gap-2">
          <BotonIcono label="Abrir menú" aria-expanded={menu} onClick={() => setMenu(true)} className="pc:hidden">
            <Menu size={24} />
          </BotonIcono>
          <span className="flex items-center gap-2.5 min-w-0 pc:shrink-0">
            <img src="/brand/logo-g.png" alt="Pizzería Gabriel" className="w-9 pc:w-14 shrink-0" />
            <span className="font-titular text-lg truncate pc:hidden max-[380px]:hidden">Pizzería Gabriel</span>
          </span>
          <nav aria-label="Secciones" className="hidden pc:flex flex-col gap-1 flex-1 min-h-0 w-full overflow-y-auto sin-scrollbar py-1">
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                title={t.label}
                className={({ isActive }) =>
                  `tocable shrink-0 py-1.5 rounded-xl text-[12px] font-bold flex flex-col items-center gap-0.5 ${isActive ? 'bg-sol text-sobre-sol' : 'text-white hover:bg-white/15'}`
                }
              >
                <t.icon size={22} className="shrink-0" />
                <span className="max-w-full px-0.5 text-center leading-tight">{corto(t)}</span>
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto pc:ml-0 flex items-center min-w-0 shrink-0 pc:w-full pc:flex-col pc:gap-1">
            {avisos}
            <span className="hidden pc:block w-full text-center leading-tight pt-1">
              <span className="block text-[12px] font-bold truncate" title={nombre || undefined}>{(nombre || '').split(' ')[0]}</span>
              <span className="block text-[11px] opacity-90 truncate">{ROL[role || 'cajero']}</span>
            </span>
            <span className="herramientas flex pc:flex-wrap pc:justify-center">
              <ConectarTelegram />
              <BotonTema />
              <BotonIcono label="Cerrar sesión" onClick={salir} className="hidden pc:inline-flex">
                <LogOut size={18} />
              </BotonIcono>
            </span>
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
                    <t.icon size={22} />
                  </span>
                  <span className="truncate max-w-full px-0.5">{corto(t)}</span>
                </>
              )}
            </NavLink>
          ))}
          {barra.length < tabs.length && (
            <button onClick={() => setMenu(true)} className={itemBarra(enMas)}>
              <span className={pildora(enMas)}>
                <Menu size={22} />
              </span>
              Más
            </button>
          )}
        </div>
      </nav>
    </div>
  );
}

const corto = (t: TabDef) => t.corto || t.label;
