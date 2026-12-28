export type Rol = 'admin' | 'jefe' | 'cajero' | 'mozo';

export interface Usuario {
  id: string;
  nombre: string;
  username: string;
  rol: Rol;
  activo: boolean;
  /** Autorizado a pasar pedidos por el bot de Telegram; jefe y admin siempre pueden */
  botPedidos?: boolean;
  createdAt: string;
}

export interface Categoria {
  id: string;
  nombre: string;
  icon: string;
  orden: number;
}

/** Pizza que se arma con varios sabores (mitad por mitad, cuarteta) */
export interface SaboresAElegir {
  /** El máximo */
  cantidad: number;
  /** Desde cuántos se puede vender. Vacío = exactamente `cantidad` */
  minimo?: number;
  /** Con tamaño, el servidor llena sabores y precios desde la carta */
  tamano?: string | null;
  opciones: { nombre: string; recargo: number }[];
}

export interface Producto {
  id: string;
  nombre: string;
  precio: number;
  categoryId: string;
  /** Qué stock descuenta: un tamaño de masa, 'bebida', 'bebida_promo' o nada. */
  control?: string | null;
  /** Vacío = producto normal */
  sabores?: SaboresAElegir | null;
}

/** Una pizza en la página web, con el precio de cada tamaño */
export interface PizzaPublica {
  nombre: string;
  tamanos: { tamano: string; precio: number }[];
}

export interface VentaItem {
  productId: string;
  producto: string;
  precio: number;
  categoryId?: string;
  categoria?: string;
  cantidad: number;
  control?: string | null;
  /** Los que eligió el cliente; `precio` ya incluye su recargo */
  sabores?: string[];
}

export interface PagoVenta {
  metodo: string;
  monto: number;
}

/** simple: solo un nombre de referencia, sin DNI y sin pasar por SUNAT */
export type TipoComprobante = 'boleta' | 'factura' | 'simple';

export interface Venta {
  id: string;
  numeroComprobante: string;
  tipoComprobante: TipoComprobante;
  metodoPago: string;
  pagos?: PagoVenta[] | null;
  delivery: boolean;
  /** Lo que se cobró por llevarlo; ya está sumado en `total` */
  costoDelivery?: number | null;
  deliveryDireccion?: string;
  /** Enlace al mapa que mandó el cliente */
  deliveryReferencia?: string;
  deliveryContacto?: string;
  deliveryNombre?: string;
  clienteDocumento?: string;
  clienteNombre?: string;
  clienteRazonSocial?: string;
  cajero?: string;
  /** Mozo que tomó el pedido; vacío si se vendió directo en caja. */
  mozo?: string | null;
  /** 'whatsapp' si llegó por el bot de Telegram; entonces `mozo` es quien lo pasó */
  origen?: string | null;
  /** Mesa o referencia, para la cocina */
  mesa?: string | null;
  sunatEstado: string;
  items: VentaItem[];
  total: number;
  igv?: number | null;
  createdAt: string;
  /** Cuándo salió del local el delivery */
  salioAt?: string | null;
  salioPor?: string | null;
  anuladaAt?: string | null;
  anuladaPor?: string | null;
  motivoAnulacion?: string | null;
  /** Lo cobrado hasta ahora. Si es menor que `total`, está pendiente de pago */
  montoPagado?: number | null;
  cobros?: PagoVenta[] | null;
  pagadoAt?: string | null;
  pagadoPor?: string | null;
  editadaAt?: string | null;
  editadaPor?: string | null;
  /** Solo al terminar de editar: qué avisar a la cocina */
  cambios?: CambiosVenta;
}

export interface CambiosVenta {
  agregados: VentaItem[];
  quitados: VentaItem[];
}

/** Lo que se manda al cobrar. Precio, cajero y número los pone el servidor. */
export type NuevaVenta = Pick<Venta, 'tipoComprobante' | 'metodoPago' | 'delivery' | 'total'> &
  Partial<Pick<Venta, 'costoDelivery' | 'deliveryDireccion' | 'deliveryReferencia' | 'deliveryContacto' | 'clienteDocumento' | 'clienteNombre' | 'pagos'>> & {
    mesa?: string;
    items: { productId: string; cantidad: number; sabores?: string[] }[];
  };

export type EstadoPedido = 'tomado' | 'enviado' | 'en_caja';

/** Pedido que toma un mozo. Al aceptarlo en caja se convierte en una venta. */
export interface Pedido {
  id: string;
  estado: EstadoPedido;
  mesa?: string | null;
  mozo: string;
  origen?: string | null;
  datos: Omit<NuevaVenta, 'items' | 'total' | 'pagos' | 'mesa'> & { pagos?: PagoVenta[] | null };
  items: VentaItem[];
  total: number;
  motivoDevolucion?: string | null;
  enviadoAt?: string | null;
  createdAt: string;
}

export interface EstadoTelegram {
  activo: boolean;
  autorizado: boolean;
  bot: string;
  conectados: number;
  plantilla: string;
}

export interface GuardarPedido extends NuevaVenta {
  enviar: boolean;
}

export interface Gasto {
  id: string;
  fecha: string;
  insumo: string;
  cantidad?: string;
  monto: number;
  hora?: string;
  registradoPor?: string;
  /** Solo en compras de gaseosas: suman al stock del día. */
  productoId?: string | null;
  unidades?: number | null;
  createdAt: string;
}

export interface ComprobanteCfg {
  ruc: string;
  razonSocial: string;
  direccion: string;
  telefono: string;
  email: string;
  serie: string;
  correlativo: number;
  leyenda: string;
}

export interface SistemaCfg {
  pdfFolder: string;
  autoPrint: boolean;
  printerName: string;
  currency: string;
  igv: number;
}

export interface Jornada {
  fecha: string;
  estado: 'abierta' | 'finalizada';
  finalizadoAt?: string;
  reabiertoAt?: string;
  reabiertoPor?: string;
  datos?: DatosCierre | null;
}

export interface ResumenDia {
  cantidadVentas: number;
  totalVentas: number;
  /** Parte de totalVentas; los cierres antiguos no lo tienen */
  totalDelivery?: number;
  /** Ventas sin cobrar del todo y cuánto falta */
  cantidadPendientes?: number;
  totalPendiente?: number;
  porMetodo: Record<string, number>;
  cantidadGastos: number;
  totalGastos: number;
}

export interface CierreInput {
  fondoInicial: number;
  gastosEfectivo: number;
  efectivoContado: number;
  observaciones?: string;
}

export interface DatosCierre extends ResumenDia, CierreInput {
  efectivoEsperado: number;
  diferencia: number;
  cerradoPor: string;
  /** Los cierres anteriores al control de stock no lo tienen. */
  stock?: StockDia;
}

/** Una masa o gaseosa en un día. Las tajadas sueltas de masa grande van como octavos. ayer + ingreso + comprado − vendido − promo = queda. */
export interface FilaStock {
  clave: string;
  nombre: string;
  ayer: number;
  ingreso: number;
  comprado: number;
  /** En la masa grande puede tener octavos: cada personal gasta una tajada de 8. */
  vendido: number;
  extraGrandes?: number;
  personales?: number;
  promo: number;
  queda: number;
  esPromo?: boolean;
}

export interface StockDia {
  masas: FilaStock[];
  gaseosas: FilaStock[];
}

export interface JornadaDia {
  fecha: string;
  jornada: Jornada | null;
  resumen: ResumenDia;
  stock?: StockDia;
}

export interface LoginResponse {
  ok: boolean;
  token: string;
  role: Rol;
  nombre: string;
  username: string;
}
