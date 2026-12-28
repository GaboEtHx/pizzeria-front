import { useEffect, useRef, useState } from 'react';
import { Minus, Package, PackageOpen, Plus, RotateCcw } from 'lucide-react';
import type { Caja } from './cajaEscena';
import { CAJA, sinMovimiento, vibrar } from './datos';
import { Escena, Sueltos, type Suelto } from './Parallax';
import { Pizza, llenar } from './Pizza';

const SUELTOS: Suelto[] = [
  { tipo: 'champinon', x: 1, y: 8, t: 6, prof: 0.22, giro: -16, grande: true },
  { tipo: 'queso', x: 84, y: 3, t: 6.5, prof: 0.3, giro: 12, chica: true },
  { tipo: 'queso', x: 93, y: 12, t: 6.5, prof: 0.3, giro: 12, grande: true },
  { tipo: 'jamon', x: 94, y: 78, t: 5.5, prof: 0.18, giro: -10, grande: true },
];

export function Caja3D() {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const dibujo = useRef<SVGSVGElement>(null);
  const caja = useRef<Caja | null>(null);
  const [estado, setEstado] = useState<'cargando' | 'lista' | 'sin3d'>('cargando');
  const [abierta, setAbierta] = useState(false);
  const [tocada, setTocada] = useState(false);

  // El motor 3D pesa: se descarga recién cuando el visitante se acerca a esta sección
  useEffect(() => {
    let viva = true;
    const ojo = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        ojo.disconnect();
        import('./cajaEscena')
          .then(({ crearCaja }) => {
            if (!viva || !lienzo.current) return;
            caja.current = crearCaja(lienzo.current, {
              pizza: new XMLSerializer().serializeToString(dibujo.current!),
              quieto: sinMovimiento(),
              alTocar: () => alternar(),
              alGirar: () => setTocada(true),
            });
            setEstado('lista');
          })
          .catch(() => viva && setEstado('sin3d'));
      },
      { rootMargin: '500px' },
    );
    ojo.observe(lienzo.current!);
    return () => {
      viva = false;
      ojo.disconnect();
      caja.current?.cerrarTodo();
      caja.current = null;
    };
  }, []);

  const alternar = () => {
    if (!caja.current) return;
    vibrar([10, 40, 14]);
    setTocada(true);
    setAbierta(caja.current.alternarTapa());
  };
  const boton = 'w-12 h-12 rounded-lg inline-flex items-center justify-center bg-white border border-slate-300 text-slate-700 hover:border-slate-500 active:scale-90 transition';

  return (
    <Escena id="caja" aria-labelledby="t-caja" className="py-16 lg:py-24 scroll-mt-16">
      <Sueltos lista={SUELTOS} />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:grid lg:grid-cols-[2fr_3fr] lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-x-10">
        <div className="lg:row-start-2">
          <h2 id="t-caja" className="pz-titulo">Dale la vuelta a nuestra caja</h2>
          <p className="mt-3 text-lg text-slate-600">Arrástrala para girarla y tócala para abrirla.</p>
        </div>
        <div className="relative mt-6 lg:mt-0 h-[23rem] sm:h-[30rem] lg:h-[36rem] lg:col-start-2 lg:row-start-1 lg:row-span-4">
          <canvas
            ref={lienzo}
            tabIndex={estado === 'lista' ? 0 : -1}
            role="img"
            aria-label="Caja de pizza en 3D. Usa las flechas para girarla y Enter para abrirla o cerrarla."
            onKeyDown={(e) => {
              const giro = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key];
              if (giro) { e.preventDefault(); caja.current?.girar(giro[0], giro[1]); }
              else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(); }
            }}
            className={`absolute inset-0 w-full h-full rounded-xl cursor-grab active:cursor-grabbing transition-opacity duration-500 ${estado === 'lista' ? '' : 'opacity-0'}`}
            style={{ touchAction: 'pan-y' }}
          />
          {estado === 'cargando' && <p className="absolute inset-0 grid place-items-center font-semibold text-slate-500">Armando la caja...</p>}
          {estado === 'sin3d' && <p className="absolute inset-0 grid place-items-center text-center font-semibold text-slate-600 px-6">Este navegador no puede mostrar la caja en 3D. Prueba con otro o actualízalo.</p>}
          {estado === 'lista' && !CAJA.tapa && <p className="absolute left-0 top-0 rounded-lg bg-amber-100 text-amber-800 text-sm font-semibold px-3 py-1.5">Diseño provisional</p>}
          {estado === 'lista' && !tocada && (
            <svg aria-hidden="true" viewBox="0 0 120 40" className="pz-mano absolute left-1/2 bottom-3 -ml-14 w-28 text-slate-500 pointer-events-none">
              <path d="M8 20h104M8 20l10-8M8 20l10 8M112 20l-10-8M112 20l-10 8" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
        {estado === 'lista' && (
          <div className="mt-4 lg:mt-8 lg:row-start-3 flex flex-wrap justify-center lg:justify-start gap-2">
            <button type="button" onClick={alternar} aria-pressed={abierta} className="pz-boton bg-red-600 hover:bg-red-700 text-white min-w-[11rem]">
              {abierta ? <Package size={19} /> : <PackageOpen size={19} />} {abierta ? 'Cerrar la caja' : 'Abrir la caja'}
            </button>
            <button type="button" className={boton} aria-label="Acercar" title="Acercar" onClick={() => caja.current?.acercar(0.85)}><Plus size={20} /></button>
            <button type="button" className={boton} aria-label="Alejar" title="Alejar" onClick={() => caja.current?.acercar(1.18)}><Minus size={20} /></button>
            <button type="button" className={boton} aria-label="Volver a la vista inicial" title="Volver a la vista inicial" onClick={() => caja.current?.reiniciar()}><RotateCcw size={19} /></button>
          </div>
        )}
        <div hidden><Pizza ref={dibujo} puestos={llenar(['pepperoni', 'champinon', 'aceituna', 'pepperoni', 'pimiento'], 22)} /></div>
      </div>
    </Escena>
  );
}
