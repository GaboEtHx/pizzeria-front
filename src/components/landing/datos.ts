/**
 * Datos de la página pública que se cambian a mano. Todo lo demás (pizzas más pedidas,
 * precios, si está abierto) sale solo del sistema.
 */
import { fechaLima } from '../../utils/formato';

/** Diámetro real de cada pizza, en centímetros. `regalo` dibuja al lado el pan al ajo y la gaseosa.
 * `dibujo`: centímetros con los que se dibuja, si debe verse distinta de su medida. Con `null` se ve "— cm". Ejemplo: diametro: 30 */
export const TAMANOS: { nombre: string; diametro: number | null; detalle: string; regalo?: boolean; dibujo?: number }[] = [
  { nombre: 'Pequeña', diametro: 30, detalle: 'Se puede pedir mitad y mitad' },
  { nombre: 'Mediana', diametro: 37, detalle: 'Combina hasta 4 sabores' },
  { nombre: 'Grande', diametro: 45, detalle: 'Combina hasta 4 sabores' },
  { nombre: 'Extra grande', diametro: 45, detalle: 'Con pan al ajo y gaseosa de litro y medio, totalmente gratis', regalo: true, dibujo: 49 },
];

/**
 * Diseño de la caja para el visor 3D. Guarda las imágenes en `public/caja/` y escribe aquí su
 * ruta, por ejemplo tapa: '/caja/tapa.jpg'. Se estampan sobre el cartón: lo blanco de la imagen no se imprime.
 * La que quede en `null` se ve en cartón liso.
 * Mientras no haya tapa, el visor avisa que el diseño es provisional.
 */
export const CAJA = {
  tapa: '/caja/tapa.png' as string | null,
  interiorTapa: null as string | null,
  frente: null as string | null,
  derecha: null as string | null,
  izquierda: null as string | null,
  atras: null as string | null,
  base: null as string | null,
  /** Medidas en centímetros. Definen la proporción de la caja. */
  ancho: 47,
  fondo: 47,
  alto: 4.5,
};

const MAYOR = Math.max(...TAMANOS.map((t) => t.dibujo ?? t.diametro ?? 0));
/** De 0 a 1: cuánto ocupa el dibujo de cada tamaño. Sin medida, algo intermedio. */
export const escalaDe = (t: (typeof TAMANOS)[number]) => (t.diametro ? (t.dibujo ?? t.diametro) / MAYOR : 0.85);

export const DIRECCION = 'Urb. Las Casuarinas II Etapa Mz Q Lt 12, Nuevo Chimbote';
export const MAPS_URL = 'https://maps.app.goo.gl/dZyGDxqxKv4AG5hM9';
/** Solo para WhatsApp. El otro número es solo para llamadas. */
export const WHATSAPP = { visible: '925 023 782', url: `https://wa.me/51925023782?text=${encodeURIComponent('Hola, Pizzería Gabriel. Quisiera hacer un pedido.')}` };
export const LLAMADAS = { visible: '944 876 608', url: 'tel:+51944876608' };
export const FACEBOOK_URL = 'https://www.facebook.com/pizzeriagabriel';
export const INSTAGRAM_URL = 'https://www.instagram.com/pizzeriagabriel.oficial/';
/** El mismo punto del enlace de arriba. Va por coordenadas porque con la ficha del local Google muestra las opiniones. */
export const MAPS_EMBED_URL = 'https://maps.google.com/maps?q=-9.1309605,-78.518098&z=17&hl=es&output=embed';

/** Abrió en los primeros días de enero del 2005: cada enero suma un año sin tocar nada. */
export const aniosAbierta = (hoy: Date = new Date()) => Number(fechaLima(hoy).slice(0, 4)) - 2005;

/** Vibración corta en celulares que la permiten. */
export const vibrar = (ms: number | number[] = 12) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* no todos los navegadores la tienen */
  }
};

export const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
