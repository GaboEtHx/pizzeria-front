/**
 * Dirección del acceso al sistema. No se enlaza desde la página pública: se escribe a mano.
 * Si la cambias, cámbiala también en public/sistema.webmanifest (id y start_url).
 */
export const RUTA_LOGIN = '/login61687';

const CLAVE_EQUIPO = 'pz_equipo';

/** Recuerda que en este equipo ya se usó el sistema, para volver al acceso cuando la sesión termina. */
export function marcarEquipo() {
  try {
    localStorage.setItem(CLAVE_EQUIPO, '1');
  } catch {
    /* ignorar */
  }
}

/** Sin sesión: los equipos del personal van al acceso; cualquier otra persona, a la página pública. */
export function rutaSinSesion() {
  try {
    if (localStorage.getItem(CLAVE_EQUIPO)) return RUTA_LOGIN;
  } catch {
    /* ignorar */
  }
  return '/';
}
