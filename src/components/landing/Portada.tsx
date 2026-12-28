import { useRef, useState, type CSSProperties } from 'react';
import { MapPin } from 'lucide-react';
import { useAbierto } from '../../utils/horario';
import { MAPS_URL, aniosAbierta, sinMovimiento, vibrar } from './datos';
import { Ingrediente, nombreDe, type Tipo } from './ingredientes';
import { BotonWhatsApp } from './Contacto';
import { Escena, Sueltos, type Suelto } from './Parallax';
import { PUESTOS, Pizza, lugar, type Puesto } from './Pizza';

const SUELTOS: Suelto[] = [
  { tipo: 'tomate', x: 83, y: 4, t: 6.5, prof: 0.34, giro: 12 },
  { tipo: 'albahaca', x: 46, y: 7, t: 5, prof: -0.18, giro: -20, grande: true },
  { tipo: 'champinon', x: 85, y: 56, t: 6.5, prof: 0.3, giro: 18 },
  { tipo: 'pimiento', x: 49, y: 60, t: 6, prof: 0.3, giro: 30, grande: true },
  { tipo: 'aceituna', x: 49, y: 90, t: 4.5, prof: 0.3, grande: true },
  { tipo: 'aceituna', x: 3, y: 89, t: 4.5, prof: 0.3, chica: true },
  { tipo: 'pimiento', x: 2, y: 62, t: 5.5, prof: 0.2, giro: 30, chica: true },
  { tipo: 'pina', x: 70, y: 1, t: 5, prof: 0.22, giro: -14, grande: true },
  { tipo: 'cebolla', x: 34, y: 86, t: 5, prof: 0.3, giro: 0, grande: true },
  { tipo: 'queso', x: 83, y: 84, t: 6.5, prof: 0.32, giro: -10 },
  { tipo: 'pepperoni', x: 94, y: 34, t: 5, prof: -0.24, giro: 0, grande: true },
  { tipo: 'jamon', x: 27, y: 2, t: 4.5, prof: 0.26, giro: 15, grande: true },
];

const INICIO: Tipo[] = ['pepperoni', 'aceituna', 'champinon', 'pepperoni', 'tomate', 'pimiento'];
const alInicio = () => Array.from({ length: PUESTOS }, (_, i): Puesto | undefined => (i % 2 ? undefined : { tipo: INICIO[(i / 2) % INICIO.length], id: `i${i}` }));

const FRESCOS: Tipo[] = ['tomate', 'albahaca', 'tomate', 'albahaca', 'pimiento'];
const TODOS: Tipo[] = ['jamon', 'champinon', 'pepperoni', 'queso', 'pina', 'aceituna', 'tocino', 'tomate', 'cebolla', 'pollo', 'pimiento', 'pepperoni'];

const PISTA = 'Toca un ingrediente y cae en la pizza';

export function Portada() {
  const pizza = useRef<HTMLButtonElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const cuenta = useRef(0);
  const [puestos, setPuestos] = useState(alInicio);
  const [fuera, setFuera] = useState(false);
  const [migas, setMigas] = useState(0);
  const [aviso, setAviso] = useState(PISTA);
  const abierto = useAbierto();

  const poner = (i: number, tipo: Tipo) => setPuestos((p) => p.map((x, k) => (k === i ? { tipo, id: `n${cuenta.current}-${i}`, cae: true } : x)));

  /** Vuela desde donde estaba hasta su sitio en la pizza. */
  const lanzar = (tipo: Tipo, desde: DOMRect, dibujo: Element | null, espera = 0) => {
    // Primero los puestos libres (impares); después reemplaza a los demás
    const n = cuenta.current++ % PUESTOS;
    const i = (n * 2 + (n < PUESTOS / 2 ? 1 : 0)) % PUESTOS;
    const p = pizza.current?.getBoundingClientRect();
    if (!p || !dibujo || !caja.current || sinMovimiento()) return poner(i, tipo);
    const l = lugar(i);
    const u = p.width / 240;
    const lado = 116 * l.escala * u;
    const marco = caja.current.getBoundingClientRect();
    const fin = { x: p.left + p.width / 2 + l.x * u - marco.left, y: p.top + p.height / 2 + l.y * u - marco.top };
    const ini = { x: desde.left + desde.width / 2 - marco.left, y: desde.top + desde.height / 2 - marco.top };
    const copia = dibujo.cloneNode(true) as HTMLElement;
    copia.setAttribute('style', `position:absolute;left:0;top:0;width:${desde.width}px;pointer-events:none;z-index:30`);
    caja.current.append(copia);
    const en = (x: number, y: number, e: number, g: number) => `translate(${x - desde.width / 2}px, ${y - desde.width / 2}px) scale(${e}) rotate(${g}deg)`;
    const fe = lado / desde.width;
    const vuelo = copia.animate(
      [
        { transform: en(ini.x, ini.y, 1, 0) },
        { transform: en((ini.x + fin.x) / 2, Math.min(ini.y, fin.y) - 60, Math.max(1, fe) * 1.15, l.giro / 2 + 90), offset: 0.55 },
        { transform: en(fin.x, fin.y, fe, l.giro) },
      ],
      { duration: 520, delay: espera, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' },
    );
    vuelo.onfinish = vuelo.oncancel = () => {
      copia.remove();
      poner(i, tipo);
    };
  };

  const alTocar = (tipo: Tipo, el: HTMLElement) => {
    vibrar();
    lanzar(tipo, el.getBoundingClientRect(), el.querySelector('svg'));
    el.animate?.([{ scale: 0 }, { scale: 1.12, offset: 0.7 }, { scale: 1 }], { duration: sinMovimiento() ? 0 : 520, delay: 260, fill: 'backwards', easing: 'ease-out' });
    const n = cuenta.current;
    setAviso(`${nombreDe(tipo)} a la pizza. ${n === 1 ? 'Ya va 1 ingrediente tuyo' : `Ya van ${n} ingredientes tuyos`}`);
  };

  const lluvia = (tipos: Tipo[]) => {
    const p = pizza.current!.getBoundingClientRect();
    tipos.forEach((t, k) => {
      const dibujo = caja.current!.querySelector(`[data-molde="${t}"] svg`);
      lanzar(t, new DOMRect(p.left + (p.width * ((k * 37) % 100)) / 100, p.top - 160, 70, 70), dibujo, k * 55);
    });
  };

  const sacarTajada = () => {
    vibrar([14, 30, 10]);
    setFuera(!fuera);
    if (!fuera) setMigas((n) => n + 1);
    setAviso(fuera ? PISTA : 'Así de crujiente. Toca otra vez para devolver la tajada');
  };

  const PALABRAS = [
    { texto: 'Fresca', color: 'text-red-600', pista: 'le cae tomate y albahaca', hacer: () => { vibrar(); lluvia(FRESCOS); setAviso('Salsa de tomates frescos e ingredientes del día'); } },
    { texto: 'Abundante', color: 'text-amber-600', pista: 'se llena de ingredientes', hacer: () => { vibrar([10, 40, 10, 40, 10]); lluvia(TODOS); setAviso('Bien servida, de borde a borde'); } },
    { texto: 'Crujiente', color: 'text-blue-600', pista: 'saca una tajada', hacer: sacarTajada },
  ];

  return (
    <Escena id="top" className="scroll-mt-16">
      <div ref={caja} className="relative">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14 sm:pt-12 lg:py-10 lg:min-h-[calc(100svh-4.25rem)] grid lg:grid-cols-[1.02fr_1fr] gap-x-6 items-center">
          <div>
            <h1 className="font-titular leading-[0.92] text-[clamp(3.9rem,18.5vw,8.6rem)] lg:text-[clamp(5rem,9.6vw,8.8rem)]">
              <span className="sr-only">Pizzería Gabriel: </span>
              {PALABRAS.map((p) => (
                <button key={p.texto} type="button" onClick={p.hacer} title={`Tócala: ${p.pista}`} className={`pz-palabra block text-left ${p.color}`}>
                  {p.texto}
                </button>
              ))}
            </h1>
            <p className="mt-5 text-slate-600 text-lg leading-relaxed max-w-md">
              Masa casera, salsa de tomates frescos y la misma receta desde enero del 2005. {aniosAbierta()} años en Nuevo Chimbote.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <BotonWhatsApp texto="Pedir por WhatsApp" />
              <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="pz-boton bg-blue-600 hover:bg-blue-700 text-white">
                <MapPin size={19} /> Cómo llegar
              </a>
              <a href="#pedidas" className="pz-boton bg-white hover:bg-realce text-slate-800 border border-slate-300">
                Ver las más pedidas
              </a>
            </div>
            <p className="mt-5 relative z-20 w-fit flex items-center gap-2.5 text-sm font-semibold text-slate-600">
              <span className={`w-2.5 h-2.5 rounded-full ${abierto ? 'bg-green-500' : 'bg-red-500'}`} />
              {abierto ? 'Abierto ahora, hasta las 11:00 p. m.' : 'Cerrado por ahora. Abrimos a las 5:00 p. m.'}
            </p>
          </div>

          <div className="relative mt-8 lg:mt-0 mx-auto w-full max-w-[27rem] lg:max-w-none">
            <div data-prof="0.1">
              <button ref={pizza} type="button" onClick={sacarTajada} aria-pressed={fuera} aria-label={fuera ? 'Devolver la tajada' : 'Sacar una tajada'} className="pz-pizza block w-full rounded-full">
                <Pizza puestos={puestos} tajadaFuera={fuera} className="w-full block" />
              </button>
              {migas > 0 && (
                <span key={migas} aria-hidden="true" className="absolute left-[62%] top-[26%] pointer-events-none">
                  {Array.from({ length: 12 }, (_, i) => (
                    <i key={i} className="pz-miga" style={{ '--dx': `${Math.cos(i * 1.9) * (50 + ((i * 23) % 70))}px`, '--dy': `${Math.sin(i * 1.9) * 60 + 40}px`, '--s': `${5 + (i % 4) * 2}px` } as CSSProperties} />
                  ))}
                </span>
              )}
            </div>
            <p role="status" className="relative z-20 mx-auto w-fit max-w-full -mt-3 lg:-mt-6 rounded-xl bg-elevado border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 text-center">
              {aviso}
            </p>
          </div>
        </div>
        <Sueltos lista={SUELTOS} alTocar={alTocar} />
        <div hidden>
          {[...new Set([...FRESCOS, ...TODOS])].map((t) => (
            <span key={t} data-molde={t}><Ingrediente tipo={t} borde={false} /></span>
          ))}
        </div>
      </div>
    </Escena>
  );
}

