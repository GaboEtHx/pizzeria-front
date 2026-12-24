import { useEffect, useState } from 'react';
import { horaLima } from './formato';

/** Horario de atención, todos los días, en hora de Perú (24 h). */
export const APERTURA = '17:00';
export const CIERRE = '23:00';
export const HORARIO = '5:00 p. m. a 11:00 p. m.';

export const estaAbierto = (d: Date = new Date()) => {
  const h = horaLima(d);
  return h >= APERTURA && h < CIERRE;
};

/** Se actualiza solo si la página queda abierta al cambiar la hora. */
export function useAbierto() {
  const [abierto, setAbierto] = useState(() => estaAbierto());
  useEffect(() => {
    const t = setInterval(() => setAbierto(estaAbierto()), 30_000);
    return () => clearInterval(t);
  }, []);
  return abierto;
}
