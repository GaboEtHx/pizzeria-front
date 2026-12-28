import { useEffect, useState } from 'react';
import { Phone } from 'lucide-react';
import { LLAMADAS, WHATSAPP, vibrar } from './datos';

const VERDE = 'bg-[#15803d] hover:bg-[#166534] text-[#fff]';

const IconoWhatsApp = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M3.4 20.6l1.3-4.4A8.8 8.8 0 1 1 7.9 19.4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M8.7 7.3c.3-.3.9-.3 1.1.1l.8 1.7c.1.3.1.5-.1.8l-.6.8c.7 1.4 1.8 2.5 3.2 3.2l.8-.7c.2-.2.5-.3.8-.1l1.7.8c.4.2.5.7.2 1.1-.6.9-1.5 1.3-2.5 1.1-3.2-.7-5.6-3.1-6.3-6.2-.2-1 .1-1.9.9-2.6z" fill="currentColor" />
  </svg>
);

export const BotonWhatsApp = ({ texto }: { texto: string }) => (
  <a href={WHATSAPP.url} target="_blank" rel="noopener noreferrer" onClick={() => vibrar()} className={`pz-boton pz-red ${VERDE}`}>
    <IconoWhatsApp /> {texto}
  </a>
);

export const BotonLlamar = ({ className = '' }: { className?: string }) => (
  <a href={LLAMADAS.url} onClick={() => vibrar()} className={`pz-boton pz-red ${className}`}>
    <Phone size={19} /> Llamar al {LLAMADAS.visible}
  </a>
);

/** Acompaña mientras se recorre la página. Se esconde donde ya hay otro botón de WhatsApp a la vista. */
export function WhatsAppFlotante() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const aLaVista = new Set<Element>();
    const ojo = new IntersectionObserver((lista) => {
      for (const e of lista) aLaVista[e.isIntersecting ? 'add' : 'delete'](e.target);
      setVisible(aLaVista.size === 0);
    });
    document.querySelectorAll('main a[href^="https://wa.me"]').forEach((a) => ojo.observe(a));
    return () => ojo.disconnect();
  }, []);
  return (
    <a
      href={WHATSAPP.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Pedir por WhatsApp"
      title="Pedir por WhatsApp"
      onClick={() => vibrar()}
      className={`pz-red pz-resorte fixed z-40 right-4 sm:right-6 bottom-[calc(1rem+env(safe-area-inset-bottom))] w-14 h-14 rounded-full grid place-items-center border-2 border-[#fff] ${VERDE} transition-[scale,visibility] duration-300 ${visible ? '' : 'invisible'}`}
      style={{ scale: visible ? '1' : '0' }}
    >
      <IconoWhatsApp className="w-8 h-8" />
    </a>
  );
}
