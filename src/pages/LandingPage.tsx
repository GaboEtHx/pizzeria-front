import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BotonTema } from '../components/BotonTema';
import { BotonIcono } from '../components/ui';
import { Caja3D } from '../components/landing/Caja3D';
import { WhatsAppFlotante } from '../components/landing/Contacto';
import { Cualidades } from '../components/landing/Cualidades';
import { MasPedidas } from '../components/landing/MasPedidas';
import { Portada } from '../components/landing/Portada';
import { Redes } from '../components/landing/Redes';
import { Tamanos } from '../components/landing/Tamanos';
import { Ubicacion } from '../components/landing/Ubicacion';
import '../components/landing/landing.css';

/**
 * Página pública de Pizzería Gabriel. Las secciones están en components/landing;
 * los datos que se cambian a mano (diámetros, imágenes de la caja), en components/landing/datos.ts.
 */

const SECCIONES = [
  { id: 'cualidades', label: 'Nuestra pizza' },
  { id: 'pedidas', label: 'Las más pedidas' },
  { id: 'tamanos', label: 'Tamaños' },
  { id: 'caja', label: 'La caja' },
  { id: 'ubicacion', label: 'Ubicación' },
];

export default function LandingPage() {
  const [menu, setMenu] = useState(false);
  const [actual, setActual] = useState('');
  const avance = useRef<HTMLDivElement>(null);

  // La franja de colores se llena según cuánto se ha recorrido, y el menú marca la sección
  useEffect(() => {
    let cuadro = 0;
    const pintar = () => {
      cuadro = 0;
      const alto = document.documentElement.scrollHeight - innerHeight;
      avance.current!.style.clipPath = `inset(0 ${100 - (alto > 0 ? scrollY / alto : 1) * 100}% 0 0)`;
      const dentro = SECCIONES.filter((s) => document.getElementById(s.id)!.getBoundingClientRect().top < innerHeight * 0.45);
      setActual(dentro[dentro.length - 1]?.id ?? '');
    };
    const pedir = () => { cuadro ||= requestAnimationFrame(pintar); };
    pintar();
    addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir);
    return () => { cancelAnimationFrame(cuadro); removeEventListener('scroll', pedir); removeEventListener('resize', pedir); };
  }, []);

  useEffect(() => {
    if (!menu) return;
    const cerrar = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    addEventListener('keydown', cerrar);
    return () => removeEventListener('keydown', cerrar);
  }, [menu]);

  return (
    <div className="min-h-screen bg-white dark:bg-slate-50 text-slate-800">
      <header className="sticky bajo:relative top-0 z-50 bg-white dark:bg-slate-50 border-b border-slate-200">
        <div className="h-1 bg-slate-200">
          <div ref={avance} className="h-full bg-gradient-to-r from-blue-600 via-amber-400 to-red-500" style={{ clipPath: 'inset(0 100% 0 0)' }} />
        </div>
        <nav aria-label="Principal" className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 shrink-0">
            <img src="/brand/logo-g.png" alt="" className="w-11" />
            <span className="font-titular text-xl text-slate-900">Pizzería Gabriel</span>
          </a>
          <div className="hidden lg:flex items-center gap-1">
            {SECCIONES.map((s) => (
              <a key={s.id} href={`#${s.id}`} aria-current={actual === s.id ? 'true' : undefined} className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${actual === s.id ? 'text-blue-700 bg-blue-50' : 'text-slate-600 hover:text-blue-600'}`}>
                {s.label}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <BotonTema />
            <Link to="/login" className="hidden sm:inline-flex items-center min-h-11 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-4 rounded-lg transition-colors">
              Ingresar
            </Link>
            <BotonIcono label={menu ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={menu} onClick={() => setMenu(!menu)} className="lg:hidden">
              {menu ? <X size={22} /> : <Menu size={22} />}
            </BotonIcono>
          </div>
        </nav>
        {menu && (
          <div className="lg:hidden absolute inset-x-0 top-full bg-white dark:bg-slate-50 border-b border-slate-200 px-4 py-3 grid gap-1 fade-in">
            {SECCIONES.map((s) => (
              <a key={s.id} href={`#${s.id}`} onClick={() => setMenu(false)} className="min-h-12 px-3 flex items-center rounded-lg font-semibold text-slate-700 hover:bg-realce">
                {s.label}
              </a>
            ))}
            <Link to="/login" className="sm:hidden mt-1 min-h-12 flex items-center justify-center bg-blue-600 text-white font-bold rounded-lg">
              Ingresar
            </Link>
          </div>
        )}
      </header>

      <main>
        <Portada />
        <Cualidades />
        <MasPedidas />
        <Tamanos />
        <Caja3D />
        <Ubicacion />
      </main>

      <WhatsAppFlotante />

      <footer className="py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 text-sm text-slate-600 font-semibold">
          <span className="flex items-center gap-2.5"><img src="/brand/logo-g.png" alt="" className="w-9" /> Pizzería Gabriel</span>
          <span>Desde enero del 2005</span>
          <Redes className="text-slate-700 border border-slate-300 hover:border-slate-500" />
        </div>
      </footer>
    </div>
  );
}
