import { createApi, fetchBaseQuery, type BaseQueryFn } from '@reduxjs/toolkit/query/react';
import { loggedOut } from '../features/auth/authSlice';
import type { RootState } from '../app/store';
import { mockBaseQuery } from '../mocks/mockBaseQuery';
import type {
  Categoria,
  CierreInput,
  ComprobanteCfg,
  Gasto,
  Jornada,
  JornadaDia,
  LoginResponse,
  PizzaPublica,
  Producto,
  SistemaCfg,
  Usuario,
  Venta,
  NuevaVenta,
  GuardarPedido,
  EstadoTelegram,
  Pedido,
  CambiosVenta,
  PagoVenta,
  TipoComprobante,
  SaboresAElegir,
} from '../types';

const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== 'false';

// En desarrollo usa el proxy de Vite ('/api/' -> localhost:3000, ver vite.config.ts).
// En producción (Vercel) apunta directo al backend real desplegado en Railway
// mediante la variable de entorno VITE_API_URL (ej: https://mi-backend.up.railway.app).
const API_BASE_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api/`
  : '/api/';

const fetchApi = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.token;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

// Si la sesión venció (24 h), vuelve al login en vez de mostrar listas vacías.
const realBaseQuery: BaseQueryFn = async (args, store, extra) => {
  const res = await fetchApi(args as any, store, extra);
  if (res.error?.status === 401 && (store.getState() as RootState).auth.token) store.dispatch(loggedOut());
  return res;
};

// Selecciona en tiempo de ejecución el motor del API: datos simulados (mock,
// por defecto) o el backend NestJS real. Los endpoints de abajo no cambian.
const dynamicBaseQuery: BaseQueryFn = (args, api, extraOptions) =>
  USE_MOCKS ? mockBaseQuery(args as any, api, extraOptions) : realBaseQuery(args as any, api, extraOptions);

export const api = createApi({
  reducerPath: 'api',
  baseQuery: dynamicBaseQuery,
  // Al volver a una pantalla, recarga si los datos tienen más de 20 s (puede haber ventas de otra caja)
  refetchOnMountOrArgChange: 20,
  tagTypes: ['Usuarios', 'Categorias', 'Productos', 'Ventas', 'Pedidos', 'Telegram', 'Gastos', 'Jornadas', 'Config', 'Tokens'],
  endpoints: (builder) => ({
    // ── AUTH ──
    login: builder.mutation<LoginResponse, { username: string; password: string }>({
      query: (body) => ({ url: 'auth/login', method: 'POST', body }),
    }),

    // ── USUARIOS ──
    getUsuarios: builder.query<Usuario[], void>({
      query: () => ({ url: 'usuarios' }),
      providesTags: ['Usuarios'],
    }),
    createUsuario: builder.mutation<{ ok: boolean; id: string }, Partial<Usuario> & { password: string }>({
      query: (body) => ({ url: 'usuarios', method: 'POST', body }),
      invalidatesTags: ['Usuarios'],
    }),
    updateUsuario: builder.mutation<{ ok: boolean }, { id: string; data: any }>({
      query: ({ id, data }) => ({ url: `usuarios/${id}`, method: 'PUT', body: data }),
      invalidatesTags: ['Usuarios', 'Telegram'],
    }),
    deleteUsuario: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `usuarios/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Usuarios'],
    }),

    // ── CATEGORÍAS ──
    /** Pública: no necesita sesión */
    getCarta: builder.query<{ categorias: Categoria[]; productos: Producto[] }, void>({
      query: () => ({ url: 'carta' }),
      providesTags: ['Categorias', 'Productos'],
    }),
    /** Pública: las 5 pizzas con más ventas, en orden */
    getMasVendidas: builder.query<PizzaPublica[], void>({ query: () => ({ url: 'carta/mas-vendidas' }) }),
    getCategorias: builder.query<Categoria[], void>({
      query: () => ({ url: 'categorias' }),
      providesTags: ['Categorias'],
    }),
    createCategoria: builder.mutation<{ ok: boolean; id: string }, { nombre: string; icon?: string }>({
      query: (body) => ({ url: 'categorias', method: 'POST', body }),
      invalidatesTags: ['Categorias'],
    }),
    updateCategoria: builder.mutation<{ ok: boolean }, { id: string; nombre: string; icon?: string }>({
      query: ({ id, ...body }) => ({ url: `categorias/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Categorias'],
    }),
    deleteCategoria: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `categorias/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Categorias', 'Productos'],
    }),

    // ── PRODUCTOS ──
    getProductos: builder.query<Producto[], void>({
      query: () => ({ url: 'productos' }),
      providesTags: ['Productos'],
    }),
    createProducto: builder.mutation<{ ok: boolean; id: string }, { nombre: string; precio: number; categoryId: string; control?: string | null; sabores?: SaboresAElegir | null }>({
      query: (body) => ({ url: 'productos', method: 'POST', body }),
      invalidatesTags: ['Productos', 'Jornadas'],
    }),
    updateProducto: builder.mutation<{ ok: boolean }, { id: string; nombre: string; precio: number; categoryId: string; control?: string | null; sabores?: SaboresAElegir | null }>({
      query: ({ id, ...body }) => ({ url: `productos/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Productos', 'Jornadas'],
    }),
    deleteProducto: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `productos/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Productos', 'Jornadas'],
    }),

    // ── VENTAS ──
    getVentas: builder.query<Venta[], void>({
      query: () => ({ url: 'ventas' }),
      providesTags: ['Ventas'],
    }),
    createVenta: builder.mutation<{ ok: boolean; id: string; numeroComprobante: string; venta: Venta }, NuevaVenta>({
      query: (body) => ({ url: 'ventas', method: 'POST', body }),
      invalidatesTags: ['Ventas', 'Jornadas', 'Config'],
    }),
    /** Solo jefe y administrador */
    getVentasAnuladas: builder.query<Venta[], void>({
      query: () => ({ url: 'ventas/anuladas' }),
      providesTags: ['Ventas'],
    }),
    anularVenta: builder.mutation<{ ok: boolean }, { id: string; motivo: string }>({
      query: ({ id, motivo }) => ({ url: `ventas/${id}/anular`, method: 'POST', body: { motivo } }),
      invalidatesTags: ['Ventas', 'Jornadas'],
    }),

    /** Mismo número de comprobante; `cambios` es lo que hay que avisar a la cocina */
    editarVenta: builder.mutation<{ ok: boolean; venta: Venta; cambios: CambiosVenta }, { id: string; data: NuevaVenta }>({
      query: ({ id, data }) => ({ url: `ventas/${id}`, method: 'PUT', body: data }),
      invalidatesTags: ['Ventas', 'Pedidos', 'Jornadas'],
    }),
    /** Cobra todo lo que falta */
    cobrarVenta: builder.mutation<{ ok: boolean; venta: Venta }, { id: string; pagos: PagoVenta[] }>({
      query: ({ id, pagos }) => ({ url: `ventas/${id}/cobro`, method: 'POST', body: { pagos } }),
      invalidatesTags: ['Ventas', 'Jornadas'],
    }),
    /** Vuelve a pendiente de pago */
    quitarCobro: builder.mutation<{ ok: boolean; venta: Venta }, string>({
      query: (id) => ({ url: `ventas/${id}/cobro`, method: 'DELETE' }),
      invalidatesTags: ['Ventas', 'Jornadas'],
    }),

    /** avisado: el bot ya le escribió a quien atiende al cliente */
    marcarSalida: builder.mutation<{ ok: boolean; avisado: boolean }, string>({
      query: (id) => ({ url: `ventas/${id}/salio`, method: 'POST' }),
      invalidatesTags: ['Ventas'],
    }),

    // ── PEDIDOS DEL MOZO ──
    getMisPedidos: builder.query<Pedido[], void>({
      query: () => ({ url: 'pedidos/mios' }),
      providesTags: ['Pedidos'],
    }),
    /** Con id corrige uno que ya existe */
    guardarPedido: builder.mutation<{ ok: boolean }, { id?: string; data: GuardarPedido }>({
      query: ({ id, data }) => ({ url: id ? `pedidos/${id}` : 'pedidos', method: id ? 'PUT' : 'POST', body: data }),
      invalidatesTags: ['Pedidos'],
    }),
    accionPedido: builder.mutation<{ ok: boolean }, { id: string; accion: 'enviar' | 'recuperar' | 'cancelar' }>({
      query: ({ id, accion }) => ({ url: `pedidos/${id}/${accion}`, method: 'POST' }),
      invalidatesTags: ['Pedidos'],
    }),
    /** Los que esperan que caja los acepte */
    getPedidosPendientes: builder.query<Pedido[], void>({
      query: () => ({ url: 'pedidos/pendientes' }),
      providesTags: ['Pedidos'],
    }),
    aceptarPedido: builder.mutation<{ ok: boolean; id: string; numeroComprobante: string; venta: Venta }, { id: string; data: NuevaVenta }>({
      query: ({ id, data }) => ({ url: `pedidos/${id}/aceptar`, method: 'POST', body: data }),
      invalidatesTags: ['Pedidos', 'Ventas', 'Jornadas', 'Config'],
    }),
    devolverPedido: builder.mutation<{ ok: boolean }, { id: string; motivo: string }>({
      query: ({ id, motivo }) => ({ url: `pedidos/${id}/devolver`, method: 'POST', body: { motivo } }),
      invalidatesTags: ['Pedidos'],
    }),

    // ── BOT DE TELEGRAM ──
    getTelegram: builder.query<EstadoTelegram, void>({
      query: () => ({ url: 'telegram/estado' }),
      providesTags: ['Telegram'],
    }),
    codigoTelegram: builder.mutation<{ enlace: string; orden: string; minutos: number }, void>({
      query: () => ({ url: 'telegram/codigo', method: 'POST' }),
    }),
    desconectarTelegram: builder.mutation<{ ok: boolean }, void>({
      query: () => ({ url: 'telegram/conexion', method: 'DELETE' }),
      invalidatesTags: ['Telegram'],
    }),

    /** Ids de los usuarios con Telegram vinculado. Solo administrador */
    getConexiones: builder.query<string[], void>({
      query: () => ({ url: 'telegram/conexiones' }),
      providesTags: ['Telegram'],
    }),
    /** Sin id, los desvincula a todos */
    desvincular: builder.mutation<{ ok: boolean }, string | void>({
      query: (id) => ({ url: `telegram/conexiones${id ? `/${id}` : ''}`, method: 'DELETE' }),
      invalidatesTags: ['Telegram'],
    }),

    // ── GASTOS ──
    getGastos: builder.query<Gasto[], void>({
      query: () => ({ url: 'gastos' }),
      providesTags: ['Gastos'],
    }),
    createGasto: builder.mutation<{ ok: boolean; id: string }, Partial<Gasto>>({
      query: (body) => ({ url: 'gastos', method: 'POST', body }),
      invalidatesTags: ['Gastos', 'Jornadas'],
    }),
    updateGasto: builder.mutation<{ ok: boolean }, { id: string; data: Partial<Gasto> }>({
      query: ({ id, data }) => ({ url: `gastos/${id}`, method: 'PUT', body: data }),
      invalidatesTags: ['Gastos', 'Jornadas'],
    }),
    deleteGasto: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `gastos/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Gastos', 'Jornadas'],
    }),

    // ── JORNADAS ──
    getJornadas: builder.query<Jornada[], void>({
      query: () => ({ url: 'jornadas' }),
      providesTags: ['Jornadas'],
    }),
    getJornada: builder.query<JornadaDia, string>({
      query: (fecha) => ({ url: `jornadas/${fecha}` }),
      providesTags: ['Jornadas'],
    }),
    /** Masas y gaseosas con las que empieza el día */
    guardarStock: builder.mutation<{ ok: boolean }, { fecha: string; ingresos: { clave: string; cantidad: number }[] }>({
      query: ({ fecha, ingresos }) => ({ url: `jornadas/${fecha}/stock`, method: 'PUT', body: { ingresos } }),
      invalidatesTags: ['Jornadas'],
    }),
    cerrarJornada: builder.mutation<{ ok: boolean }, { fecha: string; data: CierreInput }>({
      query: ({ fecha, data }) => ({ url: `jornadas/${fecha}/cerrar`, method: 'POST', body: data }),
      invalidatesTags: ['Jornadas'],
    }),
    reabrirJornada: builder.mutation<{ ok: boolean }, string>({
      query: (fecha) => ({ url: `jornadas/${fecha}/reabrir`, method: 'POST' }),
      invalidatesTags: ['Jornadas'],
    }),

    // ── CONFIG ──
    getConfig: builder.query<any, TipoComprobante | 'sistema'>({
      query: (tipo) => ({ url: `config/${tipo}` }),
      providesTags: ['Config'],
    }),
    setConfig: builder.mutation<{ ok: boolean }, { tipo: TipoComprobante | 'sistema'; data: ComprobanteCfg | SistemaCfg | any }>({
      query: ({ tipo, data }) => ({ url: `config/${tipo}`, method: 'PUT', body: data }),
      invalidatesTags: ['Config'],
    }),

    // ── TOKENS API (DNI/RUC) ──
    /** El token nunca llega al navegador: solo se sabe si está puesto. */
    getTokensApi: builder.query<{ configurado: boolean }, void>({
      query: () => ({ url: 'tokens-api' }),
      providesTags: ['Tokens'],
    }),
    setTokensApi: builder.mutation<{ ok: boolean }, string>({
      query: (token) => ({ url: 'tokens-api', method: 'PUT', body: { token } }),
      invalidatesTags: ['Tokens'],
    }),

    // ── DNI/RUC ──
    consultarDni: builder.query<{ nombre: string }, string>({
      query: (numero) => ({ url: `proxy/dni/${numero}` }),
    }),
    consultarRuc: builder.query<{ razonSocial: string }, string>({
      query: (numero) => ({ url: `proxy/ruc/${numero}` }),
    }),
  }),
});

export const {
  useLoginMutation,
  useGetUsuariosQuery,
  useCreateUsuarioMutation,
  useUpdateUsuarioMutation,
  useDeleteUsuarioMutation,
  useGetCartaQuery,
  useGetMasVendidasQuery,
  useGetCategoriasQuery,
  useCreateCategoriaMutation,
  useUpdateCategoriaMutation,
  useDeleteCategoriaMutation,
  useGetProductosQuery,
  useCreateProductoMutation,
  useUpdateProductoMutation,
  useDeleteProductoMutation,
  useGetVentasQuery,
  useCreateVentaMutation,
  useAnularVentaMutation,
  useGetVentasAnuladasQuery,
  useMarcarSalidaMutation,
  useEditarVentaMutation,
  useCobrarVentaMutation,
  useQuitarCobroMutation,
  useGetMisPedidosQuery,
  useGuardarPedidoMutation,
  useAccionPedidoMutation,
  useGetPedidosPendientesQuery,
  useAceptarPedidoMutation,
  useDevolverPedidoMutation,
  useGetTelegramQuery,
  useCodigoTelegramMutation,
  useDesconectarTelegramMutation,
  useGetConexionesQuery,
  useDesvincularMutation,
  useGetGastosQuery,
  useCreateGastoMutation,
  useUpdateGastoMutation,
  useDeleteGastoMutation,
  useGetJornadasQuery,
  useGetJornadaQuery,
  useGuardarStockMutation,
  useCerrarJornadaMutation,
  useReabrirJornadaMutation,
  useGetConfigQuery,
  useSetConfigMutation,
  useGetTokensApiQuery,
  useSetTokensApiMutation,
  useLazyConsultarDniQuery,
  useLazyConsultarRucQuery,
} = api;
