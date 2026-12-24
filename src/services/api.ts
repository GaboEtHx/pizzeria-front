import { createApi, fetchBaseQuery, type BaseQueryFn } from '@reduxjs/toolkit/query/react';
import { loggedOut } from '../features/auth/authSlice';
import type { RootState } from '../app/store';
import { mockBaseQuery } from '../mocks/mockBaseQuery';
import type {
  ApiToken,
  Categoria,
  ClienteCacheEntry,
  CierreInput,
  ComprobanteCfg,
  Gasto,
  Jornada,
  JornadaDia,
  LoginResponse,
  Producto,
  SistemaCfg,
  Usuario,
  Venta,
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
  tagTypes: ['Usuarios', 'Categorias', 'Productos', 'Ventas', 'Gastos', 'Jornadas', 'Config', 'Tokens'],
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
      invalidatesTags: ['Usuarios'],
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
    createProducto: builder.mutation<{ ok: boolean; id: string }, { nombre: string; precio: number; categoryId: string }>({
      query: (body) => ({ url: 'productos', method: 'POST', body }),
      invalidatesTags: ['Productos'],
    }),
    updateProducto: builder.mutation<{ ok: boolean }, { id: string; nombre: string; precio: number; categoryId: string }>({
      query: ({ id, ...body }) => ({ url: `productos/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Productos'],
    }),
    deleteProducto: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `productos/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Productos'],
    }),

    // ── VENTAS ──
    getVentas: builder.query<Venta[], void>({
      query: () => ({ url: 'ventas' }),
      providesTags: ['Ventas'],
    }),
    createVenta: builder.mutation<{ ok: boolean; id: string; numeroComprobante: string; venta: Venta }, Partial<Venta>>({
      query: (body) => ({ url: 'ventas', method: 'POST', body }),
      invalidatesTags: ['Ventas', 'Jornadas', 'Config'],
    }),
    deleteVenta: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `ventas/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Ventas', 'Jornadas'],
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
    cerrarJornada: builder.mutation<{ ok: boolean }, { fecha: string; data: CierreInput }>({
      query: ({ fecha, data }) => ({ url: `jornadas/${fecha}/cerrar`, method: 'POST', body: data }),
      invalidatesTags: ['Jornadas'],
    }),
    reabrirJornada: builder.mutation<{ ok: boolean }, string>({
      query: (fecha) => ({ url: `jornadas/${fecha}/reabrir`, method: 'POST' }),
      invalidatesTags: ['Jornadas'],
    }),

    // ── CONFIG ──
    getConfig: builder.query<any, 'boleta' | 'factura' | 'sistema' | 'auth'>({
      query: (tipo) => ({ url: `config/${tipo}` }),
      providesTags: ['Config'],
    }),
    setConfig: builder.mutation<{ ok: boolean }, { tipo: 'boleta' | 'factura' | 'sistema' | 'auth'; data: ComprobanteCfg | SistemaCfg | any }>({
      query: ({ tipo, data }) => ({ url: `config/${tipo}`, method: 'PUT', body: data }),
      invalidatesTags: ['Config'],
    }),

    // ── TOKENS API (DNI/RUC) ──
    getTokensApi: builder.query<ApiToken[], void>({
      query: () => ({ url: 'tokens-api' }),
      providesTags: ['Tokens'],
    }),
    setTokensApi: builder.mutation<{ ok: boolean }, ApiToken[]>({
      query: (tokens) => ({ url: 'tokens-api', method: 'PUT', body: tokens }),
      invalidatesTags: ['Tokens'],
    }),

    // ── DNI/RUC ──
    consultarDni: builder.query<any, { numero: string; token: string }>({
      query: ({ numero, token }) => ({ url: `proxy/dni/${numero}?token=${encodeURIComponent(token)}` }),
    }),
    consultarRuc: builder.query<any, { numero: string; token: string }>({
      query: ({ numero, token }) => ({ url: `proxy/ruc/${numero}?token=${encodeURIComponent(token)}` }),
    }),
    getClienteCache: builder.query<ClienteCacheEntry, string>({
      query: (docKey) => ({ url: `cliente-cache/${docKey}` }),
    }),
    setClienteCache: builder.mutation<{ ok: boolean }, { docKey: string; data: ClienteCacheEntry }>({
      query: ({ docKey, data }) => ({ url: `cliente-cache/${docKey}`, method: 'PUT', body: data }),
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
  useDeleteVentaMutation,
  useGetGastosQuery,
  useCreateGastoMutation,
  useUpdateGastoMutation,
  useDeleteGastoMutation,
  useGetJornadasQuery,
  useGetJornadaQuery,
  useCerrarJornadaMutation,
  useReabrirJornadaMutation,
  useGetConfigQuery,
  useSetConfigMutation,
  useGetTokensApiQuery,
  useSetTokensApiMutation,
  useLazyConsultarDniQuery,
  useLazyConsultarRucQuery,
  useLazyGetClienteCacheQuery,
  useSetClienteCacheMutation,
} = api;
