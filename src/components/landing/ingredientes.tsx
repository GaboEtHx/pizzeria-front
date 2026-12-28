import type { ReactNode } from 'react';

/** Dibujos en un cuadro de 100 × 100. `silueta` es el borde blanco, como el de la tajada del logo. */
const DIBUJOS = {
  pepperoni: {
    nombre: 'Pepperoni',
    silueta: 'M50 10a40 40 0 1 0 0 80a40 40 0 1 0 0-80Z',
    arte: (
      <>
        <circle cx="50" cy="50" r="40" fill="#b91c1c" />
        <circle cx="50" cy="50" r="34" fill="#dc2626" />
        <g fill="#f87171"><circle cx="38" cy="36" r="5" /><circle cx="63" cy="44" r="4" /><circle cx="45" cy="64" r="6" /><circle cx="66" cy="65" r="3.5" /><circle cx="30" cy="54" r="3" /></g>
      </>
    ),
  },
  tomate: {
    nombre: 'Tomate',
    silueta: 'M50 9c25-3 42 16 41 41s-17 42-41 41S8 75 9 50S25 12 50 9Z',
    arte: (
      <>
        <path d="M50 9c25-3 42 16 41 41s-17 42-41 41S8 75 9 50S25 12 50 9Z" fill="#dc2626" />
        <circle cx="50" cy="50" r="33" fill="#f87171" />
        <g fill="#dc2626"><path d="M47 45C36 42 28 34 32 27s15-7 16 3Z" /><path d="M55 44c-1-12 5-21 13-18s9 14-1 18Z" /><path d="M57 53c12-3 20 3 18 11s-13 9-18 0Z" /><path d="M47 55c4 11 0 21-9 20s-12-13-3-19Z" /></g>
        <g fill="#fde68a"><circle cx="40" cy="33" r="2.4" /><circle cx="64" cy="35" r="2.4" /><circle cx="66" cy="60" r="2.4" /><circle cx="40" cy="65" r="2.4" /></g>
      </>
    ),
  },
  albahaca: {
    nombre: 'Albahaca',
    silueta: 'M12 86C4 48 30 12 86 10c6 50-20 84-60 74l-8 8Z',
    arte: (
      <>
        <path d="M12 86C4 48 30 12 86 10c6 50-20 84-60 74l-8 8Z" fill="#16a34a" />
        <path d="M26 84C46 74 70 50 86 10c6 50-20 84-60 74Z" fill="#15803d" />
        <path d="M18 86C40 66 62 42 82 15M42 62l-6-24M58 45l-3-19M44 61l24 4M60 43l19 2" fill="none" stroke="#86efac" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  champinon: {
    nombre: 'Champiñón',
    silueta: 'M50 12c28 0 42 18 40 34c-1 9-14 11-26 9c-1 12 4 20 1 28c-3 6-27 6-30 0c-3-8 2-16 1-28c-12 2-25 0-26-9C8 30 22 12 50 12Z',
    arte: (
      <>
        <path d="M50 12c28 0 42 18 40 34c-1 9-14 11-26 9c-1 12 4 20 1 28c-3 6-27 6-30 0c-3-8 2-16 1-28c-12 2-25 0-26-9C8 30 22 12 50 12Z" fill="#c8a27c" />
        <path d="M50 19c23 0 35 14 33 26c-1 5-12 5-23 3c-1 14 3 22 1 31c-3 3-19 3-22 0c-2-9 2-17 1-31c-11 2-22 2-23-3c-2-12 10-26 33-26Z" fill="#f5e6d3" />
        <path d="M26 43c4 3 10 2 15-1M74 43c-4 3-10 2-15-1" fill="none" stroke="#8b6646" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  aceituna: {
    nombre: 'Aceituna',
    silueta: 'M50 14a36 36 0 1 0 0 72a36 36 0 1 0 0-72Z',
    arte: (
      <>
        <path fillRule="evenodd" d="M50 14a36 36 0 1 0 0 72a36 36 0 1 0 0-72ZM50 36a14 14 0 1 1 0 28a14 14 0 1 1 0-28Z" fill="#312e3f" />
        <circle cx="50" cy="50" r="14" fill="#facc15" />
        <path d="M24 42c3-9 9-15 18-18" fill="none" stroke="#7c7893" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  },
  pimiento: {
    nombre: 'Pimiento',
    silueta: 'M50 15c10-10 32-6 36 10c3 11-4 18-2 26c5 18-6 36-22 34c-6-1-8-5-14-5s-10 8-19 6C12 82 8 62 16 50c4-7-2-14 2-24C24 10 40 6 50 15Z',
    arte: (
      <>
        <path fillRule="evenodd" d="M50 15c10-10 32-6 36 10c3 11-4 18-2 26c5 18-6 36-22 34c-6-1-8-5-14-5s-10 8-19 6C12 82 8 62 16 50c4-7-2-14 2-24C24 10 40 6 50 15ZM50 28c-7-6-18-3-20 5c-2 7 2 12-1 19c-4 9-1 20 7 21c5 1 8-5 14-5s9 5 14 4c8-1 11-11 7-20c-3-7 2-12 1-19c-2-9-14-12-22-5Z" fill="#16a34a" />
        <path d="M50 28v12M36 71l6-10M63 71l-6-10" stroke="#4ade80" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  },
  pina: {
    nombre: 'Piña',
    silueta: 'M10 40C30 14 70 14 90 40L66 80c-9-8-23-8-32 0Z',
    arte: (
      <>
        <path d="M10 40C30 14 70 14 90 40L66 80c-9-8-23-8-32 0Z" fill="#fbbf24" />
        <path d="M10 40C30 14 70 14 90 40l-5 8C68 26 32 26 15 48Z" fill="#d97706" />
        <path d="M34 42l7 30M50 38v32M66 42l-7 30" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  jamon: {
    nombre: 'Jamón',
    silueta: 'M20 18c18-8 44-8 62 2c8 18 6 44-4 60c-18 8-42 8-58 0C10 62 10 36 20 18Z',
    arte: (
      <>
        <path d="M20 18c18-8 44-8 62 2c8 18 6 44-4 60c-18 8-42 8-58 0C10 62 10 36 20 18Z" fill="#fb7185" />
        <path d="M27 26c14-6 34-6 48 1c6 15 4 33-3 46c-14 5-32 5-45 0c-7-14-7-32 0-47Z" fill="#fda4af" />
        <path d="M36 42c8-5 14 5 24-1M34 60c10 5 18-6 30 0" fill="none" stroke="#fecdd3" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  },
  cebolla: {
    nombre: 'Cebolla',
    silueta: 'M50 12a38 38 0 1 0 0 76a38 38 0 1 0 0-76Z',
    arte: (
      <>
        <circle cx="50" cy="50" r="38" fill="#7e22ce" />
        <circle cx="50" cy="50" r="32" fill="#f3e8ff" />
        <circle cx="50" cy="50" r="24" fill="#a855f7" />
        <circle cx="50" cy="50" r="20" fill="#faf5ff" />
        <circle cx="50" cy="50" r="11" fill="#c084fc" />
        <circle cx="50" cy="50" r="7" fill="#faf5ff" />
      </>
    ),
  },
  queso: {
    nombre: 'Queso',
    silueta: 'M8 56L66 18c16 4 24 16 26 30v32H8Z',
    arte: (
      <>
        <path d="M8 56L66 18c16 4 24 16 26 30Z" fill="#fde68a" />
        <path d="M8 56l84-8v32H8Z" fill="#fbbf24" />
        <g fill="#d97706"><ellipse cx="30" cy="66" rx="8" ry="6" /><ellipse cx="62" cy="62" rx="6" ry="5" /><ellipse cx="80" cy="71" rx="5" ry="4" /></g>
        <ellipse cx="62" cy="36" rx="8" ry="4.5" fill="#fbbf24" />
      </>
    ),
  },
  tocino: {
    nombre: 'Tocino',
    silueta: 'M10 30c14-14 26 10 40 0s26-14 40-2v38c-14-12-26-8-40 2s-26-14-40 0Z',
    arte: (
      <>
        <path d="M10 30c14-14 26 10 40 0s26-14 40-2v38c-14-12-26-8-40 2s-26-14-40 0Z" fill="#b91c1c" />
        <path d="M10 41c14-14 26 10 40 0s26-14 40-2v8c-14-12-26-8-40 2s-26-14-40 0Z" fill="#fecaca" />
        <path d="M10 57c14-14 26 10 40 0s26-14 40-2v4c-14-12-26-8-40 2s-26-14-40 0Z" fill="#fca5a5" />
      </>
    ),
  },
  brocoli: {
    nombre: 'Brócoli',
    silueta: 'M40 90c0-14-2-20-12-24C10 66 6 48 18 40c-2-16 12-24 22-18c6-14 28-12 32 2c14-2 22 12 14 22c6 12-4 24-18 20c-8 6-8 14-8 24Z',
    arte: (
      <>
        <path d="M40 90c0-16-4-24-14-30h48c-10 8-14 16-14 30Z" fill="#a3e635" />
        <path d="M28 66C10 66 6 48 18 40c-2-16 12-24 22-18c6-14 28-12 32 2c14-2 22 12 14 22c6 12-4 24-18 20c-8 5-14 1-18-2c-6 6-16 6-22 2Z" fill="#15803d" />
        <g fill="#22c55e"><circle cx="32" cy="40" r="7" /><circle cx="54" cy="30" r="8" /><circle cx="70" cy="46" r="7" /><circle cx="48" cy="50" r="5" /></g>
      </>
    ),
  },
  pollo: {
    nombre: 'Pollo',
    silueta: 'M18 34c12-20 34-12 46-16c16-2 24 14 20 28c6 14-6 32-22 32c-14 8-34 6-40-8c-12-8-12-24-4-36Z',
    arte: (
      <>
        <path d="M18 34c12-20 34-12 46-16c16-2 24 14 20 28c6 14-6 32-22 32c-14 8-34 6-40-8c-12-8-12-24-4-36Z" fill="#d9a066" />
        <path d="M27 38c10-14 26-7 36-10c10-1 15 9 12 18c3 10-4 21-15 21c-10 5-24 4-28-5c-8-6-10-16-5-24Z" fill="#f7d9ae" />
        <path d="M38 42l18-5M40 56l22-5" stroke="#b9763c" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  },
  carne: {
    nombre: 'Carne',
    silueta: 'M22 28c10-14 28-6 36-10c18-4 30 14 24 28c6 18-10 34-24 32c-14 10-36 4-38-12C8 56 10 38 22 28Z',
    arte: (
      <>
        <path d="M22 28c10-14 28-6 36-10c18-4 30 14 24 28c6 18-10 34-24 32c-14 10-36 4-38-12C8 56 10 38 22 28Z" fill="#6b3a1e" />
        <g fill="#8f5530"><circle cx="38" cy="38" r="10" /><circle cx="62" cy="36" r="9" /><circle cx="54" cy="58" r="11" /><circle cx="32" cy="58" r="7" /></g>
        <g fill="#b57a4d"><circle cx="36" cy="35" r="4" /><circle cx="60" cy="33" r="3.5" /><circle cx="51" cy="54" r="4.5" /></g>
      </>
    ),
  },
  tajada: {
    nombre: 'Tajada de pizza',
    silueta: 'M50 94L10 26C30 4 70 4 90 26Z',
    arte: (
      <>
        <path d="M50 94L10 26C30 4 70 4 90 26Z" fill="#d9923b" />
        <path d="M50 90L17 33C34 18 66 18 83 33Z" fill="#fcd34d" />
        <circle cx="38" cy="38" r="8.5" fill="#dc2626" /><circle cx="63" cy="42" r="8.5" fill="#dc2626" /><circle cx="50" cy="63" r="7.5" fill="#dc2626" />
        <path d="M48 30c5-5 9-3 10 1c-4 3-7 3-10-1ZM40 53c5-2 8 0 8 3c-4 2-7 1-8-3Z" fill="#16a34a" />
      </>
    ),
  },
} satisfies Record<string, { nombre: string; silueta: string; arte: ReactNode }>;

export type Tipo = keyof typeof DIBUJOS;
export const nombreDe = (t: Tipo) => DIBUJOS[t].nombre;

export function Ingrediente({ tipo, borde = true, className }: { tipo: Tipo; borde?: boolean; className?: string }) {
  const d = DIBUJOS[tipo];
  return (
    <svg viewBox="-8 -8 116 120" className={className} aria-hidden="true">
      {borde && (
        <>
          <path d={d.silueta} transform="translate(0 5)" fill="#0f172a" stroke="#0f172a" strokeWidth="14" strokeLinejoin="round" opacity=".22" />
          <path d={d.silueta} fill="#fff" stroke="#fff" strokeWidth="12" strokeLinejoin="round" />
        </>
      )}
      {d.arte}
    </svg>
  );
}

/** Solo el dibujo, para ponerlo dentro de otro SVG. */
export const Arte = ({ tipo }: { tipo: Tipo }) => <>{DIBUJOS[tipo].arte}</>;
