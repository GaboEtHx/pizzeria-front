import type { Categoria, Gasto, Jornada, Pedido, Producto, Usuario, Venta } from '../types';
import {
  BOLETA_CFG_SEED,
  CATEGORIAS_SEED,
  FACTURA_CFG_SEED,
  GASTOS_SEED,
  PASSWORDS_SEED,
  PRODUCTOS_SEED,
  SISTEMA_CFG_SEED,
  USUARIOS_SEED,
  VENTAS_SEED,
} from './seedData';

const STORAGE_KEY = 'pz_mock_db_v5';

export interface MockDbShape {
  usuarios: Usuario[];
  passwords: Record<string, string>; // username -> password (solo para el mock; nunca así en un backend real)
  categorias: Categoria[];
  productos: Producto[];
  ventas: Venta[];
  pedidos: (Pedido & { username: string })[];
  gastos: Gasto[];
  jornadas: Record<string, Jornada>;
  /** fecha -> masa o bebida -> cantidad puesta ese día */
  ingresos: Record<string, Record<string, number>>;
  config: { boleta: any; factura: any; simple?: any; sistema: any };
  tokenConfigurado?: boolean;
}

function seedFresh(): MockDbShape {
  return {
    usuarios: structuredClone(USUARIOS_SEED),
    passwords: structuredClone(PASSWORDS_SEED),
    categorias: structuredClone(CATEGORIAS_SEED),
    productos: structuredClone(PRODUCTOS_SEED),
    ventas: structuredClone(VENTAS_SEED),
    pedidos: [],
    gastos: structuredClone(GASTOS_SEED),
    jornadas: {},
    ingresos: {},
    config: {
      boleta: structuredClone(BOLETA_CFG_SEED),
      factura: structuredClone(FACTURA_CFG_SEED),
      sistema: structuredClone(SISTEMA_CFG_SEED),
    },
  };
}

let _cache: MockDbShape | null = null;

export function loadDb(): MockDbShape {
  if (_cache) return _cache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      _cache = JSON.parse(raw);
      return _cache!;
    }
  } catch {
    /* ignora datos corruptos y re-siembra */
  }
  _cache = seedFresh();
  persist();
  return _cache;
}

export function persist() {
  if (!_cache) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(_cache));
  } catch {
    /* localStorage lleno o no disponible: continuar solo en memoria */
  }
}

export function resetMockDb() {
  _cache = seedFresh();
  persist();
}
