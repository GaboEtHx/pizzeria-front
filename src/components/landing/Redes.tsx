import { FACEBOOK_URL, INSTAGRAM_URL } from './datos';

const REDES = [
  {
    nombre: 'Facebook',
    url: FACEBOOK_URL,
    icono: <path d="M14 22v-8h2.8l.5-3.4H14V8.5c0-1 .4-1.7 1.8-1.7h1.7v-3c-.5-.1-1.4-.2-2.5-.2-2.7 0-4.4 1.6-4.4 4.5v2.5H7.7V14h2.9v8z" fill="currentColor" />,
  },
  {
    nombre: 'Instagram',
    url: INSTAGRAM_URL,
    icono: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="17.3" cy="6.7" r="1.4" fill="currentColor" />
      </>
    ),
  },
];

/** Enlaces a las redes. `texto` muestra también el nombre. */
export function Redes({ texto = false, className = '' }: { texto?: boolean; className?: string }) {
  return (
    <div className="flex flex-wrap gap-3">
      {REDES.map((r) => (
        <a key={r.nombre} href={r.url} target="_blank" rel="noopener noreferrer" aria-label={`${r.nombre} de Pizzería Gabriel`} className={`pz-boton pz-red ${texto ? '' : '!px-0 w-12'} ${className}`}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">{r.icono}</svg>
          {texto && r.nombre}
        </a>
      ))}
    </div>
  );
}
