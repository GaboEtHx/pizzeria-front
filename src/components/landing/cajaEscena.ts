import * as T from 'three';
import { CAJA } from './datos';

export interface Caja {
  /** Devuelve si queda abierta. */
  alternarTapa(): boolean;
  girar(dx: number, dy: number): void;
  acercar(factor: number): void;
  reiniciar(): void;
  cerrarTodo(): void;
}

const CARTON = '#d8ae78';
const CARTON_DENTRO = '#c99b62';
const VISTA = { giro: -0.4, alto: 0.86, lejos: 1 };

/** Cartón con sus fibras. Con `dibujo`, lo estampa encima como tinta: lo blanco deja ver el cartón. */
function carton(color: string, lado: number, dibujo?: { ruta: string; ancho: number; alListo: () => void }) {
  const c = document.createElement('canvas');
  c.width = c.height = lado;
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  g.fillRect(0, 0, lado, lado);
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = i % 2 ? 'rgba(90, 55, 20, .10)' : 'rgba(255, 232, 196, .13)';
    g.fillRect(Math.random() * lado, Math.random() * lado, (6 + Math.random() * 26) * (lado / 1024), lado / 700);
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  if (dibujo) {
    const img = new Image();
    img.onload = () => {
      const ancho = lado * dibujo.ancho;
      const alto = (ancho * img.height) / img.width;
      if (dibujo.ancho === 1) g.globalCompositeOperation = 'multiply';
      g.globalAlpha = 0.94;
      g.drawImage(img, (lado - ancho) / 2, dibujo.ancho === 1 ? 0 : (lado - alto) / 2, ancho, dibujo.ancho === 1 ? lado : alto);
      t.needsUpdate = true;
      dibujo.alListo();
    };
    img.src = dibujo.ruta;
  }
  return t;
}

export function crearCaja(lienzo: HTMLCanvasElement, op: { pizza: string; quieto: boolean; alTocar: () => void; alGirar: () => void }): Caja {
  const render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  render.setPixelRatio(Math.min(devicePixelRatio, 2));
  render.shadowMap.enabled = true;
  render.shadowMap.type = T.PCFShadowMap;

  const escena = new T.Scene();
  const camara = new T.PerspectiveCamera(32, 1, 0.1, 50);
  escena.add(new T.HemisphereLight('#ffffff', '#b9a68c', 1.9));
  const sol = new T.DirectionalLight('#fff4e0', 2.4);
  sol.position.set(-2.2, 4.5, 2.6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  sol.shadow.radius = 5;
  sol.shadow.bias = -0.0008;
  sol.shadow.normalBias = 0.01;
  Object.assign(sol.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 9 });
  escena.add(sol);

  // Todo se mide contra el lado más largo de la caja
  const u = 2 / Math.max(CAJA.ancho, CAJA.fondo);
  const W = CAJA.ancho * u;
  const D = CAJA.fondo * u;
  const H = CAJA.alto * u;
  const G = 0.014;

  let cuadro = 0;
  const pedir = () => { cuadro ||= requestAnimationFrame(pintar); };

  const material = (map: T.Texture) => new T.MeshStandardMaterial({ map, roughness: 0.92 });
  const liso = (color: string) => new T.MeshStandardMaterial({ color, roughness: 0.92 });
  const fuera = material(carton(CARTON, 1024));
  const dentro = material(carton(CARTON_DENTRO, 1024));
  const estampa = (ruta: string) => material(carton(CARTON, 2048, { ruta, ancho: 1, alListo: pedir }));
  const cara = (ruta: string | null) => (ruta ? estampa(ruta) : fuera);

  const caja = new T.Group();
  escena.add(caja);
  const pieza = (padre: T.Object3D, medidas: [number, number, number], en: [number, number, number], caras: Partial<Record<number, T.Material>> = {}, resto: T.Material = fuera) => {
    const mats = Array.from({ length: 6 }, (_, i) => caras[i] ?? resto);
    const m = new T.Mesh(new T.BoxGeometry(...medidas), mats);
    m.position.set(...en);
    m.castShadow = m.receiveShadow = true;
    padre.add(m);
    return m;
  };
  // Orden de caras en three: +x, -x, +y, -y, +z, -z
  pieza(caja, [W, G, D], [0, G / 2, 0], { 2: dentro, 3: cara(CAJA.base) });
  pieza(caja, [W, H, G], [0, H / 2, D / 2 - G / 2], { 4: cara(CAJA.frente), 5: dentro });
  pieza(caja, [W, H, G], [0, H / 2, -D / 2 + G / 2], { 5: cara(CAJA.atras), 4: dentro });
  pieza(caja, [G, H, D], [W / 2 - G / 2, H / 2, 0], { 0: cara(CAJA.derecha), 1: dentro });
  pieza(caja, [G, H, D], [-W / 2 + G / 2, H / 2, 0], { 1: cara(CAJA.izquierda), 0: dentro });

  // La tapa gira sobre el borde de atrás
  const bisagra = new T.Group();
  bisagra.position.set(0, H + 0.001, -D / 2);
  caja.add(bisagra);
  // Sin diseño de tapa, va el logo solo
  const tapa = CAJA.tapa ? estampa(CAJA.tapa) : material(carton(CARTON, 1024, { ruta: '/brand/logo-g.png', ancho: 0.62, alListo: pedir }));
  pieza(bisagra, [W, G, D], [0, G / 2, D / 2], { 2: tapa, 3: CAJA.interiorTapa ? cara(CAJA.interiorTapa) : dentro });
  // Pestañas que entran en la caja
  const pestana = H * 0.72;
  pieza(bisagra, [W - G * 4, pestana, G], [0, -pestana / 2, D - G * 2.2], {}, dentro);
  pieza(bisagra, [G, pestana, D * 0.86], [W / 2 - G * 2.2, -pestana / 2, D / 2], {}, dentro);
  pieza(bisagra, [G, pestana, D * 0.86], [-W / 2 + G * 2.2, -pestana / 2, D / 2], {}, dentro);

  // La pizza de adentro es el mismo dibujo de la portada
  const lienzoPizza = document.createElement('canvas');
  lienzoPizza.width = lienzoPizza.height = 1024;
  const texPizza = new T.CanvasTexture(lienzoPizza);
  texPizza.colorSpace = T.SRGBColorSpace;
  texPizza.anisotropy = 8;
  const foto = new Image();
  foto.onload = () => {
    // El dibujo ocupa 200 de 240: se amplía para que el borde llegue al del disco
    lienzoPizza.getContext('2d')!.drawImage(foto, -110, -110, 1244, 1244);
    texPizza.needsUpdate = true;
    pedir();
  };
  foto.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(op.pizza.replace('<svg ', '<svg width="1244" height="1244" '))}`;
  const radio = Math.min(W, D) / 2 - 0.07;
  const masa = liso('#c98237');
  const pizza = new T.Mesh(new T.CylinderGeometry(radio, radio * 0.97, 0.045, 72), [masa, new T.MeshStandardMaterial({ map: texPizza, roughness: 0.7 }), masa]);
  pizza.position.y = G + 0.024;
  pizza.rotation.y = Math.PI / 2;
  pizza.receiveShadow = true;
  caja.add(pizza);

  const piso = new T.Mesh(new T.PlaneGeometry(9, 9), new T.ShadowMaterial({ opacity: 0.24 }));
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  escena.add(piso);

  // ── Movimiento: lo pedido (meta) y lo que se ve (ahora) ──
  const meta = { ...VISTA, tapa: 0 };
  const ahora = { ...VISTA, giro: op.quieto ? VISTA.giro : VISTA.giro - 1.4, tapa: 0 };
  let vTapa = 0;
  let antes = 0;
  let proporcion = 1;

  function pintar(t: number) {
    cuadro = 0;
    const dt = Math.min(0.033, (t - antes) / 1000 || 0.016);
    antes = t;
    const k = op.quieto ? 1 : 1 - Math.exp(-dt * 8);
    ahora.giro += (meta.giro - ahora.giro) * k;
    ahora.alto += (meta.alto - ahora.alto) * k;
    ahora.lejos += (meta.lejos - ahora.lejos) * k;
    if (op.quieto) ahora.tapa = meta.tapa;
    else {
      // Resorte: la tapa rebota apenas al abrir y no atraviesa la caja al cerrar
      vTapa += ((meta.tapa - ahora.tapa) * 70 - vTapa * 11) * dt;
      ahora.tapa += vTapa * dt;
      if (ahora.tapa < 0) { ahora.tapa = 0; vTapa *= -0.25; }
    }
    bisagra.rotation.x = -ahora.tapa;
    caja.rotation.y = ahora.giro;

    const apertura = Math.min(1, ahora.tapa / 1.9);
    // En pantallas angostas se aleja para que la caja entre completa
    const d = (5.3 + apertura * 1.8) * ahora.lejos * Math.max(1, 1.28 / proporcion);
    const bajo = ahora.alto < 0;
    camara.position.set(0, Math.sin(ahora.alto) * d + 0.1, Math.cos(ahora.alto) * d);
    camara.lookAt(0, 0.12 + apertura * 0.8, 0);
    piso.visible = !bajo;
    render.render(escena, camara);

    const falta = Math.abs(meta.giro - ahora.giro) + Math.abs(meta.alto - ahora.alto) + Math.abs(meta.lejos - ahora.lejos) + Math.abs(meta.tapa - ahora.tapa) + Math.abs(vTapa);
    if (falta > 0.002) pedir();
  }

  const medir = () => {
    const { clientWidth: w, clientHeight: h } = lienzo;
    if (!w || !h) return;
    proporcion = w / h;
    render.setSize(w, h, false);
    camara.aspect = proporcion;
    camara.updateProjectionMatrix();
    // setSize borra el lienzo: se pinta ya para que no parpadee
    cancelAnimationFrame(cuadro);
    pintar(performance.now());
  };
  const tamano = new ResizeObserver(medir);
  tamano.observe(lienzo);

  const girar = (dx: number, dy: number) => {
    meta.giro += dx;
    meta.alto = Math.min(1.5, Math.max(-0.95, meta.alto + dy));
    pedir();
  };

  // ── Dedo y mouse. En celular, deslizar hacia arriba o abajo sigue moviendo la página ──
  const rayo = new T.Raycaster();
  let agarre: { x: number; y: number; id: number; recorrido: number } | null = null;
  const alBajar = (e: PointerEvent) => {
    if (e.button !== 0 || agarre) return;
    agarre = { x: e.clientX, y: e.clientY, id: e.pointerId, recorrido: 0 };
    lienzo.setPointerCapture(e.pointerId);
  };
  const alMover = (e: PointerEvent) => {
    if (e.pointerId !== agarre?.id) return;
    const dx = e.clientX - agarre.x;
    const dy = e.clientY - agarre.y;
    agarre.recorrido += Math.abs(dx) + Math.abs(dy);
    agarre.x = e.clientX;
    agarre.y = e.clientY;
    if (agarre.recorrido < 6) return;
    op.alGirar();
    girar(dx * 0.009, dy * 0.006);
  };
  const alSoltar = (e: PointerEvent) => {
    if (e.pointerId !== agarre?.id) return;
    const fueToque = agarre.recorrido < 6 && e.type === 'pointerup';
    agarre = null;
    if (!fueToque) return;
    const r = lienzo.getBoundingClientRect();
    rayo.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camara);
    if (rayo.intersectObject(caja, true).length) op.alTocar();
  };
  lienzo.addEventListener('pointerdown', alBajar);
  lienzo.addEventListener('pointermove', alMover);
  lienzo.addEventListener('pointerup', alSoltar);
  lienzo.addEventListener('pointercancel', alSoltar);

  medir();

  return {
    alternarTapa() {
      meta.tapa = meta.tapa ? 0 : 1.92;
      pedir();
      return meta.tapa > 0;
    },
    girar,
    acercar(f) {
      meta.lejos = Math.min(1.5, Math.max(0.55, meta.lejos * f));
      pedir();
    },
    reiniciar() {
      // Vuelve por el camino corto aunque haya dado varias vueltas
      const vuelta = Math.PI * 2;
      ahora.giro -= Math.round((ahora.giro - VISTA.giro) / vuelta) * vuelta;
      Object.assign(meta, VISTA);
      pedir();
    },
    cerrarTodo() {
      cancelAnimationFrame(cuadro);
      cuadro = -1; // una textura que termine de cargar tarde ya no pinta
      tamano.disconnect();
      lienzo.removeEventListener('pointerdown', alBajar);
      lienzo.removeEventListener('pointermove', alMover);
      lienzo.removeEventListener('pointerup', alSoltar);
      lienzo.removeEventListener('pointercancel', alSoltar);
      escena.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat() as T.MeshStandardMaterial[]) { m.map?.dispose(); m.dispose(); }
      });
      render.dispose();
    },
  };
}
