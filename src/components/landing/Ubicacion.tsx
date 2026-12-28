import { useEffect, useState } from 'react';
import { Check, Clock, Copy, MapPin } from 'lucide-react';
import { APERTURA, HORARIO, useAbierto } from '../../utils/horario';
import { horaLima } from '../../utils/formato';
import { BotonLlamar, BotonWhatsApp } from './Contacto';
import { Redes } from './Redes';
import { DIRECCION, MAPS_EMBED_URL, MAPS_URL, WHATSAPP, vibrar } from './datos';
import { Escena, Sueltos, type Suelto } from './Parallax';

const SUELTOS: Suelto[] = [
  { tipo: 'tajada', x: 82, y: 1, t: 7, prof: 0.22, giro: 20 },
  { tipo: 'albahaca', x: 43, y: 82, t: 5, prof: 0.16, giro: -30, grande: true },
  { tipo: 'tomate', x: -2, y: 84, t: 6.5, prof: 0.26, giro: 10, grande: true },
];

/** "3 h 20 min" */
function faltaPara(hora: string) {
  const min = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
  const m = (min(hora) - min(horaLima()) + 1440) % 1440;
  return [m >= 60 && `${Math.floor(m / 60)} h`, m % 60 > 0 && `${m % 60} min`].filter(Boolean).join(' ');
}

export function Ubicacion() {
  const abierto = useAbierto();
  const [copiada, setCopiada] = useState<boolean | null>(null);
  const [, reloj] = useState(0);
  useEffect(() => {
    const t = setInterval(() => reloj((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);
  const copiar = async () => {
    vibrar();
    const ok = await navigator.clipboard.writeText(`Pizzería Gabriel, ${DIRECCION}`).then(() => true, () => false);
    setCopiada(ok);
    setTimeout(() => setCopiada(null), 2500);
  };

  return (
    <Escena id="ubicacion" aria-labelledby="t-ubicacion" className="py-16 lg:py-24 bg-slate-900 dark:border-t border-slate-200 text-white scroll-mt-16">
      <Sueltos lista={SUELTOS} />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-[1fr_1.25fr] gap-10 lg:gap-14 items-center">
        <div>
          <h2 id="t-ubicacion" className="pz-titulo !text-[#fff]">Te esperamos en Nuevo Chimbote</h2>
          <p className="mt-6 flex items-start gap-3 text-lg text-[#cbd5e1]"><MapPin size={22} className="shrink-0 mt-1 text-[#f87171]" /> {DIRECCION}</p>
          <p className="mt-3 flex items-start gap-3 text-lg text-[#cbd5e1]">
            <Clock size={22} className="shrink-0 mt-1 text-[#fbbf24]" />
            <span>
              Todos los días, de {HORARIO.replace(/(\d) p\. m\./g, '$1\u00a0p.\u00a0m.')}
              <b className="block text-[#fff]">{abierto ? `Abierto ahora. Cerramos en ${faltaPara('23:00')}` : `Abrimos en ${faltaPara(APERTURA)}`}</b>
            </span>
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="pz-boton bg-[#facc15] hover:bg-[#fde047] text-[#0f172a]">
              <MapPin size={19} /> Abrir en Google Maps
            </a>
            <button type="button" onClick={copiar} className="pz-boton border border-[#64748b] hover:bg-[#ffffff14] text-[#fff]">
              {copiada ? <Check size={19} className="text-[#4ade80]" /> : <Copy size={19} />}
              <span aria-live="polite">{copiada === null ? 'Copiar dirección' : copiada ? 'Dirección copiada' : 'No se pudo copiar'}</span>
            </button>
          </div>
          <p className="mt-8 mb-3 font-bold text-[#fff]">Haz tu pedido</p>
          <div className="flex flex-wrap gap-3">
            <BotonWhatsApp texto={`WhatsApp ${WHATSAPP.visible}`} />
            <BotonLlamar className="border border-[#64748b] hover:bg-[#ffffff14] text-[#fff]" />
          </div>
          <p className="mt-8 mb-3 font-bold text-[#fff]">Síguenos</p>
          <Redes texto className="border border-[#64748b] hover:bg-[#ffffff14] text-[#fff]" />
        </div>
        <div className="aspect-[4/3] rounded-xl overflow-hidden border-4 border-[#fff] bg-[#334155]">
          <iframe title="Mapa de Pizzería Gabriel" src={MAPS_EMBED_URL} className="w-full h-full border-0" loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade" />
        </div>
      </div>
    </Escena>
  );
}
