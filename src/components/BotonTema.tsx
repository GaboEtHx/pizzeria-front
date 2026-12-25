import { Moon, Sun } from 'lucide-react';
import { alternarTema, useOscuro } from '../utils/tema';
import { BotonIcono } from './ui';

/** Muestra el tema al que se va a cambiar. */
export function BotonTema({ className }: { className?: string }) {
  const oscuro = useOscuro();
  return (
    <BotonIcono label={oscuro ? 'Usar modo claro' : 'Usar modo oscuro'} onClick={alternarTema} className={className}>
      {oscuro ? <Sun size={19} /> : <Moon size={19} />}
    </BotonIcono>
  );
}
