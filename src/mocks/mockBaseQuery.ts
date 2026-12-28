import { masVendidas } from './mockMasVendidas';
import type { BaseQueryFn } from '@reduxjs/toolkit/query';
import type { TipoComprobante, VentaItem } from '../types';
import { cobrosDe, fechaLima, horaLima, pagosDe, redondear, saldoDe } from '../utils/formato';
import { claveItem, precioCon } from '../utils/sabores';
import type { MockDbShape } from './mockDb';
import { deducirControl, stockDia } from './mockStock';
import { loadDb, persist } from './mockDb';

// ID simple para registros nuevos creados desde el mock
function uid() {
  return `id_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function resumenDia(db: MockDbShape, fecha: string) {
  const ventas = db.ventas.filter((v) => !v.anuladaAt && fechaLima(v.createdAt) === fecha);
  const gastos = db.gastos.filter((g) => g.fecha === fecha);
  const porMetodo: Record<string, number> = {};
  for (const v of ventas) for (const p of pagosDe(v)) porMetodo[p.metodo] = redondear((porMetodo[p.metodo] || 0) + p.monto);
  return {
    cantidadVentas: ventas.length,
    totalVentas: redondear(ventas.reduce((s, v) => s + v.total, 0)),
    totalDelivery: redondear(ventas.reduce((s, v) => s + (v.costoDelivery || 0), 0)),
    cantidadPendientes: ventas.filter((v) => saldoDe(v) > 0).length,
    totalPendiente: redondear(ventas.reduce((s, v) => s + saldoDe(v), 0)),
    porMetodo,
    cantidadGastos: gastos.length,
    totalGastos: redondear(gastos.reduce((s, g) => s + g.monto, 0)),
  };
}

export interface ApiArgs {
  url: string;
  method?: string;
  body?: any;
}

interface MockSession {
  token: string;
  role: string;
  username: string;
}

const SESSION_KEY = 'pz_mock_session';

function getSessionFromToken(token: string): MockSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as MockSession;
    return s.token === token ? s : null;
  } catch {
    return null;
  }
}

function latency() {
  // Simula la red para que loaders/spinners se vean como en producción
  return new Promise((r) => setTimeout(r, 180 + Math.random() * 220));
}

function err(status: number, data: any) {
  return { error: { status, data } };
}

/**
 * baseQuery "falso": interpreta las mismas rutas /api/* que expone el backend
 * NestJS real, pero resolviendo todo contra datos en memoria/localStorage.
 * Así los componentes y los endpoints de RTK Query quedan escritos una sola
 * vez: para pasar a producción solo hay que cambiar VITE_USE_MOCKS a false.
 */
export const mockBaseQuery: BaseQueryFn<ApiArgs, unknown, { status: number; data: any }> = async (args) => {
  await latency();
  const db = loadDb();
  const method = (args.method || 'GET').toUpperCase();
  const url = args.url.replace(/^\/+/, '');
  const parts = url.split('?')[0].split('/').filter(Boolean);
  const body = args.body;

  const authHeader = (globalThis as any).__pz_authToken as string | undefined;
  const session = authHeader ? getSessionFromToken(authHeader) : null;

  try {
    // ── AUTH ──
    if (parts[0] === 'auth' && parts[1] === 'login' && method === 'POST') {
      const username = String(body?.username || '').trim().toLowerCase();
      const password = String(body?.password || '');
      const user = db.usuarios.find((u) => u.username === username && u.activo);
      if (!user || db.passwords[username] !== password) {
        return err(401, { detail: 'Usuario o contraseña incorrectos' });
      }
      const token = uid();
      localStorage.setItem(SESSION_KEY, JSON.stringify({ token, role: user.rol, username: user.username }));
      return {
        data: { ok: true, token, role: user.rol, nombre: user.nombre, username: user.username },
      };
    }
    if (parts[0] === 'auth' && parts[1] === 'logout') {
      localStorage.removeItem(SESSION_KEY);
      return { data: { ok: true } };
    }

    // Todo lo demás requiere "sesión" simulada
    if (parts[0] === 'carta' && parts[1] === 'mas-vendidas') return { data: masVendidas(db.productos, db.ventas) };
    if (parts[0] === 'carta') return { data: { categorias: db.categorias, productos: db.productos.filter((p) => p.control !== 'bebida_promo') } };

    if (!session) return err(401, { detail: 'Sesión no válida o expirada' });
    const requireAdmin = () => session.role === 'admin';
    const requireAdminOrJefe = () => session.role === 'admin' || session.role === 'jefe';

    const cerrada = (fecha: string) => db.jornadas[fecha]?.estado === 'finalizada';
    const errCerrada = () => err(400, { message: 'La caja de ese día ya está cerrada. Pide al jefe que la reabra.' });

    // ── USUARIOS ──
    if (parts[0] === 'usuarios') {
      if (!requireAdmin()) return err(403, { detail: 'Solo el administrador puede realizar esta acción' });
      if (method === 'GET' && parts.length === 1) {
        return { data: db.usuarios.map(({ ...u }) => u) };
      }
      if (method === 'POST' && parts.length === 1) {
        const username = String(body.username).trim().toLowerCase();
        if (db.usuarios.some((u) => u.username === username)) {
          return err(400, { detail: 'Ya existe un usuario con ese nombre de usuario' });
        }
        const user = {
          id: uid(),
          nombre: body.nombre.trim(),
          username,
          rol: body.rol,
          activo: true,
          createdAt: new Date().toISOString(),
        };
        db.usuarios.push(user);
        db.passwords[username] = body.password;
        persist();
        return { data: { ok: true, id: user.id } };
      }
      if (method === 'PUT' && parts.length === 2) {
        const u = db.usuarios.find((x) => x.id === parts[1]);
        if (!u) return err(404, { detail: 'Usuario no encontrado' });
        u.nombre = body.nombre;
        u.rol = body.rol;
        if (body.activo !== undefined) u.activo = body.activo;
        if (body.botPedidos !== undefined) u.botPedidos = body.botPedidos;
        if (body.password) db.passwords[u.username] = body.password;
        persist();
        return { data: { ok: true } };
      }
      if (method === 'DELETE' && parts.length === 2) {
        const u = db.usuarios.find((x) => x.id === parts[1]);
        if (u) u.activo = false;
        persist();
        return { data: { ok: true } };
      }
    }

    // ── CATEGORIAS ──
    if (parts[0] === 'categorias') {
      if (method === 'GET' && parts.length === 1) return { data: db.categorias };
      if (!requireAdmin()) return err(403, { detail: 'Solo el administrador puede realizar esta acción' });
      if (method === 'POST' && parts.length === 1) {
        const maxOrden = db.categorias.reduce((m, c) => Math.max(m, c.orden), 0);
        const cat = { id: uid(), nombre: body.nombre, icon: body.icon || '🍕', orden: maxOrden + 1 };
        db.categorias.push(cat);
        persist();
        return { data: { ok: true, id: cat.id } };
      }
      if (method === 'PUT' && parts.length === 2) {
        const c = db.categorias.find((x) => x.id === parts[1]);
        if (c) {
          c.nombre = body.nombre;
          c.icon = body.icon || '🍕';
        }
        persist();
        return { data: { ok: true } };
      }
      if (method === 'DELETE' && parts.length === 2) {
        db.categorias = db.categorias.filter((x) => x.id !== parts[1]);
        db.productos = db.productos.filter((p) => p.categoryId !== parts[1]);
        persist();
        return { data: { ok: true } };
      }
    }

    // ── PRODUCTOS ──
    const quitarPromo = () => db.productos.forEach((p) => p.control === 'bebida_promo' && (p.control = 'bebida'));
    if (parts[0] === 'productos') {
      if (method === 'GET' && parts.length === 1) return { data: structuredClone(db.productos) };
      if (!requireAdmin()) return err(403, { detail: 'Solo el administrador puede realizar esta acción' });
      if (method === 'POST' && parts.length === 1) {
        const prod = { id: uid(), nombre: body.nombre, precio: Number(body.precio), categoryId: body.categoryId, control: body.control !== undefined ? body.control : deducirControl(body.nombre, db.categorias.find((c) => c.id === body.categoryId)?.nombre), sabores: body.sabores ?? null };
        if (prod.control === 'bebida_promo') quitarPromo();
        db.productos.push(prod);
        persist();
        return { data: { ok: true, id: prod.id } };
      }
      if (method === 'PUT' && parts.length === 2) {
        const p = db.productos.find((x) => x.id === parts[1]);
        if (p) {
          p.nombre = body.nombre;
          p.precio = Number(body.precio);
          p.categoryId = body.categoryId;
          if (body.control === 'bebida_promo') quitarPromo();
          if (body.control !== undefined) p.control = body.control;
          if (body.sabores !== undefined) p.sabores = body.sabores;
        }
        persist();
        return { data: { ok: true } };
      }
      if (method === 'DELETE' && parts.length === 2) {
        db.productos = db.productos.filter((x) => x.id !== parts[1]);
        persist();
        return { data: { ok: true } };
      }
    }

    // ── VENTAS ──
    const detallar = (items: any[]) =>
      items.map((i) => {
        const p = db.productos.find((x) => x.id === i.productId)!;
        return { ...i, producto: p.nombre, precio: precioCon(p, i.sabores), categoryId: p.categoryId, control: p.control ?? null, categoria: db.categorias.find((c) => c.id === p.categoryId)?.nombre };
      });
    const vender = (id: string, mozo: string | null) => {
      const tipo: TipoComprobante = body.tipoComprobante;
      const cfg = (db.config[tipo] ??= { serie: 'P001', correlativo: 1 });
      const n = cfg.correlativo || 1;
      cfg.correlativo = n + 1;
      const venta = {
        id,
        numeroComprobante: `${cfg.serie}-${String(n).padStart(6, '0')}`,
        tipoComprobante: tipo,
        metodoPago: body.metodoPago,
        pagos: body.metodoPago === 'mixto' ? body.pagos : null,
        igv: db.config.sistema.igv ?? 18,
        delivery: !!body.delivery,
        costoDelivery: body.delivery ? (body.costoDelivery ?? null) : null,
        deliveryDireccion: body.deliveryDireccion,
        deliveryReferencia: body.deliveryReferencia,
        deliveryContacto: body.deliveryContacto,
        deliveryNombre: body.deliveryNombre,
        clienteDocumento: body.clienteDocumento,
        clienteNombre: body.clienteNombre,
        clienteRazonSocial: body.clienteRazonSocial,
        cajero: session.username,
        mozo,
        mesa: body.mesa || null,
        sunatEstado: tipo === 'simple' ? 'NO_APLICA' : 'PENDIENTE',
        montoPagado: 0,
        cobros: null,
        items: detallar(body.items),
        total: Number(body.total),
        createdAt: new Date().toISOString(),
      };
      db.ventas.push(venta);
      persist();
      return { data: { ok: true, id, numeroComprobante: venta.numeroComprobante, venta: structuredClone(venta) } };
    };
    if (session.role === 'mozo' && ['ventas', 'gastos'].includes(parts[0])) return err(403, { message: 'No tienes permisos para realizar esta acción' });

    if (parts[0] === 'telegram' && parts[1] === 'conexiones') return { data: [] };
    if (parts[0] === 'telegram') return { data: { activo: false, autorizado: true, bot: '', conectados: 0, plantilla: '' } };

    // ── PEDIDOS DEL MOZO ──
    if (parts[0] === 'pedidos') {
      const ahora = new Date().toISOString();
      const contenido = () => {
        const { items, total, mesa, enviar, ...datos } = body;
        return { mesa: mesa || null, datos, items: detallar(items), total, estado: enviar ? ('enviado' as const) : ('tomado' as const), enviadoAt: enviar ? ahora : null, ...(enviar && { motivoDevolucion: null }) };
      };
      if (parts[1] === 'mios') {
        return { data: structuredClone(db.pedidos.filter((p) => p.username === session.username && (p.estado !== 'en_caja' || fechaLima(p.createdAt) === fechaLima())).reverse()) };
      }
      if (parts[1] === 'pendientes') return { data: structuredClone(db.pedidos.filter((p) => p.estado === 'enviado')) };
      if (method === 'POST' && parts.length === 1) {
        const mozo = db.usuarios.find((u) => u.username === session.username)!.nombre;
        db.pedidos.push({ id: uid(), mozo, username: session.username, createdAt: ahora, ...contenido() });
        persist();
        return { data: { ok: true } };
      }
      const accion = method === 'PUT' ? 'editar' : parts[2];
      const desde = ['aceptar', 'devolver', 'recuperar'].includes(accion) ? 'enviado' : 'tomado';
      const p = db.pedidos.find((x) => x.id === parts[1]);
      if (p?.estado !== desde) return err(409, { message: 'El pedido ya cambió de estado. Revisa la lista' });
      if (accion === 'aceptar') {
        if (cerrada(fechaLima())) return errCerrada();
        p.estado = 'en_caja';
        return vender(p.id, p.mozo);
      }
      if (accion === 'editar') Object.assign(p, contenido());
      if (accion === 'enviar') Object.assign(p, { estado: 'enviado', enviadoAt: ahora, motivoDevolucion: null });
      if (accion === 'recuperar') Object.assign(p, { estado: 'tomado', enviadoAt: null });
      if (accion === 'devolver') Object.assign(p, { estado: 'tomado', enviadoAt: null, motivoDevolucion: body.motivo });
      if (accion === 'cancelar') db.pedidos = db.pedidos.filter((x) => x !== p);
      persist();
      return { data: { ok: true } };
    }

    if (parts[0] === 'ventas') {
      if (method === 'GET' && parts.length === 1) return { data: structuredClone(db.ventas.filter((v) => !v.anuladaAt)) };
      if (method === 'GET' && parts[1] === 'anuladas') return { data: structuredClone(db.ventas.filter((v) => v.anuladaAt)) };
      if (method === 'POST' && parts.length === 1) {
        if (cerrada(fechaLima())) return errCerrada();
        return vender(uid(), null);
      }
      if (method === 'PUT' || parts[2] === 'cobro') {
        const v = db.ventas.find((x) => x.id === parts[1]);
        if (!v || v.anuladaAt) return err(409, { message: 'La venta no existe o está anulada' });
        if (cerrada(fechaLima(v.createdAt))) return errCerrada();
        const ahora = new Date().toISOString();
        const antes = v.items;
        const poner = (pagos: { metodo: string; monto: number }[]) => {
          const m = new Map<string, number>();
          for (const p of pagos) if (p.monto > 0) m.set(p.metodo, redondear((m.get(p.metodo) || 0) + p.monto));
          const lista = [...m].map(([metodo, monto]) => ({ metodo, monto }));
          Object.assign(v, { metodoPago: lista.length === 1 ? lista[0].metodo : 'mixto', pagos: lista.length === 1 ? null : lista });
          return lista;
        };
        if (method === 'DELETE') Object.assign(v, { montoPagado: 0, cobros: null, pagadoAt: null, pagadoPor: null });
        else if (method === 'POST') Object.assign(v, { cobros: poner([...cobrosDe(v), ...body.pagos]), montoPagado: v.total, pagadoAt: ahora, pagadoPor: session.username });
        else {
          const cobrado = cobrosDe(v);
          const pagado = redondear(cobrado.reduce((s, p) => s + p.monto, 0));
          if (body.total < pagado) return err(400, { message: `El cliente ya pagó ${pagado.toFixed(2)}. Quita primero la marca de pagado` });
          poner([...cobrado, { metodo: v.metodoPago === 'mixto' ? 'efectivo' : v.metodoPago, monto: redondear(body.total - pagado) }]);
          const { mesa, delivery, deliveryDireccion, deliveryContacto, clienteDocumento, clienteNombre, total } = body;
          Object.assign(v, { mesa: mesa || null, delivery, deliveryDireccion, deliveryContacto, clienteDocumento, clienteNombre, total, costoDelivery: delivery ? (body.costoDelivery ?? null) : null });
          Object.assign(v, { items: detallar(body.items), montoPagado: pagado, cobros: cobrado, editadaAt: ahora, editadaPor: session.username });
        }
        const mas = (a: VentaItem[], b: VentaItem[]) =>
          a.map((i) => ({ ...i, cantidad: i.cantidad - (b.find((x) => claveItem(x) === claveItem(i))?.cantidad || 0) })).filter((i) => i.cantidad > 0);
        persist();
        return { data: structuredClone({ ok: true, venta: v, cambios: { agregados: mas(v.items, antes), quitados: mas(antes, v.items) } }) };
      }
      if (method === 'POST' && parts[2] === 'salio') {
        const v = db.ventas.find((x) => x.id === parts[1]);
        if (!v?.delivery || v.salioAt || v.anuladaAt) return err(409, { message: 'Ese pedido ya salió, se anuló o no es delivery' });
        Object.assign(v, { salioAt: new Date().toISOString(), salioPor: session.username });
        persist();
        return { data: { ok: true, avisado: false } };
      }
      if (method === 'POST' && parts[2] === 'anular') {
        if (!requireAdminOrJefe()) return err(403, { detail: 'No tienes permisos para anular ventas' });
        const v0 = db.ventas.find((v) => v.id === parts[1]);
        if (v0 && cerrada(fechaLima(v0.createdAt))) return errCerrada();
        if (v0) Object.assign(v0, { anuladaAt: new Date().toISOString(), anuladaPor: session.username, motivoAnulacion: body.motivo });
        persist();
        return { data: { ok: true } };
      }
    }

    // ── GASTOS ──
    if (parts[0] === 'gastos') {
      if (method === 'GET' && parts.length === 1) return { data: db.gastos };
      if (method === 'POST' && parts.length === 1) {
        const now = new Date();
        if (cerrada(body.fecha || fechaLima())) return errCerrada();
        const gasto = {
          id: uid(),
          fecha: body.fecha || fechaLima(),
          insumo: body.insumo,
          cantidad: body.cantidad,
          monto: Number(body.monto),
          hora: body.hora || horaLima(),
          registradoPor: session.username,
          productoId: body.productoId || null,
          unidades: body.productoId ? Number(body.unidades) : null,
          createdAt: now.toISOString(),
        };
        db.gastos.push(gasto);
        persist();
        return { data: { ok: true, id: gasto.id } };
      }
      if (method === 'PUT' && parts.length === 2) {
        const g = db.gastos.find((x) => x.id === parts[1]);
        if (g) Object.assign(g, body);
        persist();
        return { data: { ok: true } };
      }
      if (method === 'DELETE' && parts.length === 2) {
        const g0 = db.gastos.find((g) => g.id === parts[1]);
        if (g0 && cerrada(g0.fecha)) return errCerrada();
        db.gastos = db.gastos.filter((x) => x.id !== parts[1]);
        persist();
        return { data: { ok: true } };
      }
    }

    // ── JORNADAS ──
    if (parts[0] === 'jornadas') {
      if (!requireAdminOrJefe()) return err(403, { message: 'No tienes permisos para realizar esta acción' });
      if (method === 'GET' && parts.length === 1) return { data: Object.values(db.jornadas).sort((a, b) => b.fecha.localeCompare(a.fecha)) };
      if (method === 'GET' && parts.length === 2) return { data: { fecha: parts[1], jornada: db.jornadas[parts[1]] || null, resumen: resumenDia(db, parts[1]), stock: stockDia(db, parts[1]) } };
      if (method === 'PUT' && parts[2] === 'stock') {
        if (cerrada(parts[1])) return errCerrada();
        db.ingresos[parts[1]] = { ...db.ingresos[parts[1]], ...Object.fromEntries(body.ingresos.map((i: any) => [i.clave, i.cantidad])) };
        persist();
        return { data: { ok: true } };
      }
      if (method === 'POST' && parts[2] === 'cerrar') {
        if (session.role !== 'jefe') return err(403, { message: 'No tienes permisos para realizar esta acción' });
        if (cerrada(parts[1])) return errCerrada();
        const r = resumenDia(db, parts[1]);
        const efectivoEsperado = redondear(body.fondoInicial + (r.porMetodo.efectivo || 0) - body.gastosEfectivo);
        const datos = { ...r, ...body, efectivoEsperado, diferencia: redondear(body.efectivoContado - efectivoEsperado), cerradoPor: session.username, stock: stockDia(db, parts[1]) };
        db.jornadas[parts[1]] = { fecha: parts[1], estado: 'finalizada', finalizadoAt: new Date().toISOString(), datos };
        persist();
        return { data: { ok: true } };
      }
      if (method === 'POST' && parts[2] === 'reabrir') {
        Object.assign(db.jornadas[parts[1]], { estado: 'abierta', reabiertoAt: new Date().toISOString(), reabiertoPor: session.username });
        persist();
        return { data: { ok: true } };
      }
    }

    // ── CONFIG ──
    if (parts[0] === 'config') {
      const tipo = parts[1];
      if (method === 'GET') return { data: structuredClone(db.config[tipo as keyof typeof db.config] || {}) };
      if (method === 'PUT') {
        if (!requireAdmin()) return err(403, { detail: 'Solo el administrador puede realizar esta acción' });
        db.config[tipo as keyof typeof db.config] = body;
        persist();
        return { data: { ok: true } };
      }
    }

    // ── TOKEN DNI/RUC ──
    if (parts[0] === 'tokens-api') {
      if (!requireAdmin()) return err(403, { detail: 'Solo el administrador puede realizar esta acción' });
      if (method === 'GET') return { data: { configurado: !!db.tokenConfigurado } };
      db.tokenConfigurado = true;
      persist();
      return { data: { ok: true } };
    }

    // ── DNI/RUC (simulado: devuelve un nombre de ejemplo) ──
    if (parts[0] === 'proxy' && parts[1] === 'dni') return { data: { nombre: 'Cliente De Prueba Mock' } };
    if (parts[0] === 'proxy' && parts[1] === 'ruc') return { data: { razonSocial: 'EMPRESA DE PRUEBA MOCK S.A.C.' } };

    return err(404, { detail: `Ruta mock no implementada: ${method} /${url}` });
  } catch (e: any) {
    return err(500, { detail: e?.message || 'Error inesperado en el mock' });
  }
};
