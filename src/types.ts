export type Rol = 'admin' | 'jefe' | 'cajero';

export interface Usuario {
  id: string;
  nombre: string;
  username: string;
  rol: Rol;
  activo: boolean;
  createdAt: string;
}

export interface Categoria {
  id: string;
  nombre: string;
  icon: string;
  orden: number;
}

export interface Producto {
  id: string;
  nombre: string;
  precio: number;
  categoryId: string;
}

export interface VentaItem {
  productId: string;
  producto: string;
  precio: number;
  categoryId?: string;
  categoria?: string;
  cantidad: number;
}

export interface PagoVenta {
  metodo: string;
  monto: number;
}

export interface Venta {
  id: string;
  numeroComprobante: string;
  tipoComprobante: 'boleta' | 'factura';
  metodoPago: string;
  pagos?: PagoVenta[] | null;
  delivery: boolean;
  deliveryDireccion?: string;
  deliveryReferencia?: string;
  deliveryContacto?: string;
  deliveryNombre?: string;
  clienteDocumento?: string;
  clienteNombre?: string;
  clienteRazonSocial?: string;
  cajero?: string;
  sunatEstado: string;
  items: VentaItem[];
  total: number;
  igv?: number | null;
  createdAt: string;
  anuladaAt?: string | null;
  anuladaPor?: string | null;
  motivoAnulacion?: string | null;
}

/** Lo que se manda al cobrar. Precio, cajero y número los pone el servidor. */
export type NuevaVenta = Pick<Venta, 'tipoComprobante' | 'metodoPago' | 'delivery' | 'total'> &
  Partial<Pick<Venta, 'deliveryDireccion' | 'deliveryContacto' | 'clienteDocumento' | 'clienteNombre' | 'pagos'>> & {
    items: { productId: string; cantidad: number }[];
  };

export interface Gasto {
  id: string;
  fecha: string;
  insumo: string;
  cantidad?: string;
  monto: number;
  hora?: string;
  registradoPor?: string;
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
}

export interface JornadaDia {
  fecha: string;
  jornada: Jornada | null;
  resumen: ResumenDia;
}

export interface LoginResponse {
  ok: boolean;
  token: string;
  role: Rol;
  nombre: string;
  username: string;
}
