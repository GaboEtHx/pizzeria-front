import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BotonTema } from '../components/BotonTema';
import { LoginForm, type EstadoLogin } from '../components/LoginForm';
import { Pizza, PUESTOS } from '../components/landing/Pizza';
import type { Tipo } from '../components/landing/ingredientes';
import { useModoSistema } from '../utils/sistema';
import { HORARIO, useAbierto } from '../utils/horario';
import '../components/landing/landing.css';

const TIPOS: Tipo[] = ['pepperoni', 'albahaca', 'champinon', 'aceituna', 'pimiento', 'jamon'];

/**
 * Página de acceso al panel, separada de la landing pública. La pizza acompaña: cada letra del
 * usuario le pone un ingrediente y la tajada encaja al entrar.
 */
export default function LoginPage() {
  useModoSistema();
  const abierto = useAbierto();
  const [e, setE] = useState<EstadoLogin>({ letras: 0, clave: false, entrando: false, error: '' });
  const cuantos = Math.min(PUESTOS, 7 + e.letras * 2);
  const puestos = useMemo(() => Array.from({ length: cuantos }, (_, i) => ({ tipo: TIPOS[i % TIPOS.length], id: i, cae: i >= 7 })), [cuantos]);
  const sal = e.entrando ? 0 : e.clave ? 0.7 : e.letras ? 1.3 : 2;

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-white">
      <div className="riel relative bg-riel text-white overflow-hidden lg:w-[52%] shrink-0 pt-[env(safe-area-inset-top)]">
        <Link to="/" className="[@media(display-mode:standalone)]:hidden absolute z-10 left-4 sm:left-6 top-[calc(1rem+env(safe-area-inset-top))] inline-flex items-center gap-2 min-h-11 text-sm font-bold">
          <ArrowLeft size={18} /> Volver a la página
        </Link>
        <BotonTema className="absolute z-10 right-3 top-[calc(1rem+env(safe-area-inset-top))]" />

        <div className="h-60 bajo:h-28 lg:h-full lg:min-h-[34rem] flex items-end lg:items-center justify-center">
          {/* Plato amarillo, como el fondo del logo */}
          <div className={`pizza-login relative w-[19rem] lg:w-[min(31rem,40vw)] aspect-square translate-y-[38%] lg:translate-y-0 shrink-0 ${e.error ? 'sacude' : ''}`} key={e.error} style={{ '--sal': sal } as React.CSSProperties}>
            <span className="absolute inset-0 rounded-full bg-[#ffdd00] ring-[10px] ring-[#e3201b]" />
            <div className={`absolute inset-[-5%] ${e.entrando ? 'gira' : ''}`}>
              <Pizza puestos={puestos} tajadaFuera className="w-full h-full" />
            </div>
          </div>
        </div>
        <p className="hidden lg:block absolute left-6 bottom-6 text-sm font-semibold">
          <span className="font-titular text-2xl block mb-0.5">Pizzería Gabriel</span>
          {abierto ? 'Abierto ahora' : 'Cerrado ahora'}. Atención de {HORARIO}
        </p>
      </div>
      <main className="relative flex-1 flex justify-center lg:items-center px-5 pt-8 pb-[calc(2rem+env(safe-area-inset-bottom))] bg-white">
        <LoginForm onEstado={setE} />
      </main>
    </div>
  );
}
