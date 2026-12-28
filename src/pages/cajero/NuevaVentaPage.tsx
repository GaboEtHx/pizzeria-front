import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Bike, Blend, ChevronRight, Minus, Plus, Search, Send, ShoppingBasket, Store, Trash2, X } from 'lucide-react';
import {
  useGetCategoriasQuery,
  useGetProductosQuery,
  useCreateVentaMutation,
  useAceptarPedidoMutation,
  useEditarVentaMutation,
  useGuardarPedidoMutation,
  useGetConfigQuery,
  useLazyConsultarDniQuery,
  useLazyConsultarRucQuery,
} from '../../services/api';
import { useAppSelector } from '../../app/hooks';
import { Spinner } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { VentaDetalle } from '../../components/VentaDetalle';
import { Boton, BotonIcono, Opciones, Vacio, campo, etiqueta, tarjeta } from '../../components/ui';
import { agruparCarta, columnas, normalizar, type GrupoCarta } from '../../utils/carta';
import { ElegirSabores } from '../../components/ElegirSabores';
import { cabenSabores, claveItem, cuantosSabores, paraEnviar, porciones, precioCon } from '../../utils/sabores';
import { guardarBorrador, leerBorrador } from '../../utils/borrador';
import { useBloquearScroll, useDosColumnas } from '../../utils/pantalla';
import { mensajeError, nombreComprobante, nombreMetodo, redondear } from '../../utils/formato';
import type { Producto, TipoComprobante, Venta, VentaItem } from '../../types';

const METODOS_PAGO = [
  { id: 'efectivo', label: 'Efectivo' },
  { id: 'yape', label: 'Yape' },
  { id: 'plin', label: 'Plin' },
  { id: 'tarjeta', label: 'Tarjeta' },
  { id: 'mixto', label: 'Mixto' },
];

const METODOS_MIXTO = ['efectivo', 'yape', 'plin', 'tarjeta'];

export default function NuevaVentaPage() {
  const { data: categorias = [] } = useGetCategoriasQuery();
  const { data: carta, isLoading: cargandoCarta, isError: errorCarta, refetch: recargarCarta } = useGetProductosQuery();
  // La gaseosa de regalo de las extra grandes no se vende sola
  const productos = useMemo(() => (carta || []).filter((p) => p.control !== 'bebida_promo'), [carta]);
  const { data: sistemaCfg } = useGetConfigQuery('sistema');
  const [createVenta, { isLoading: vendiendo }] = useCreateVentaMutation();
  const [aceptarPedido, { isLoading: aceptando }] = useAceptarPedidoMutation();
  const [guardarPedido, { isLoading: mandando }] = useGuardarPedidoMutation();
  const [editarVenta, { isLoading: editando }] = useEditarVentaMutation();
  const guardando = vendiendo || aceptando || mandando || editando;
  const navigate = useNavigate();
  const [consultarDni] = useLazyConsultarDniQuery();
  const [consultarRuc] = useLazyConsultarRucQuery();
  const { username, role } = useAppSelector((s) => s.auth);
  // El mozo usa esta misma pantalla, pero su pedido va a caja en vez de registrarse como venta
  const esMozo = role === 'mozo';
  const toast = useToast();

  const currency = sistemaCfg?.currency || 'S/';

  const [borrador] = useState(() => leerBorrador(username));
  const [items, setItems] = useState<VentaItem[]>(borrador.items || []);
  const [search, setSearch] = useState('');
  const [categoria, setCategoria] = useState('');
  const [tipoComprobante, setTipoComprobante] = useState<TipoComprobante>(borrador.tipoComprobante || 'boleta');
  const [clienteDocumento, setClienteDocumento] = useState(borrador.clienteDocumento || '');
  const [clienteNombre, setClienteNombre] = useState(borrador.clienteNombre || '');
  const [metodoPago, setMetodoPago] = useState(borrador.metodoPago || 'efectivo');
  const [montos, setMontos] = useState<Record<string, string>>(borrador.montos || {}); // desglose del pago mixto
  const [ventaLista, setVentaLista] = useState<Venta | null>(null);
  const [esDelivery, setEsDelivery] = useState(borrador.esDelivery || false);
  const [deliveryReferencia, setDeliveryReferencia] = useState(borrador.deliveryReferencia || ''); // enlace al mapa
  const [deliveryDireccion, setDeliveryDireccion] = useState(borrador.deliveryDireccion || '');
  const [deliveryContacto, setDeliveryContacto] = useState(borrador.deliveryContacto || '');
  const [costoTxt, setCostoTxt] = useState(borrador.costoDelivery || '');
  const [mesa, setMesa] = useState(borrador.mesa || '');
  const [pedido, setPedido] = useState(borrador.pedido || null);
  const [venta, setVenta] = useState(borrador.venta || null); // ya registrada, se está cambiando
  const [buscandoCliente, setBuscandoCliente] = useState(false);
  // Con un borrador recuperado, el nombre ya viene puesto: no volver a consultar
  const ultimoDocConsultado = useRef(borrador.clienteNombre ? borrador.clienteDocumento || '' : '');

  // En celular el pedido se abre encima de la carta. Vive en la URL para que
  // el botón "atrás" del teléfono lo cierre en vez de salir de la pantalla.
  const [params, setParams] = useSearchParams();
  const dosColumnas = useDosColumnas();
  const pedidoAbierto = params.has('pedido') && !dosColumnas;
  const abrirPedido = () => setParams({ pedido: '1' });
  const cerrarPedido = () => setParams({}, { replace: true });
  useBloquearScroll(pedidoAbierto);

  useEffect(() => {
    guardarBorrador(username, {
      items,
      tipoComprobante,
      clienteDocumento,
      clienteNombre,
      metodoPago,
      montos,
      esDelivery,
      deliveryDireccion,
      deliveryReferencia,
      deliveryContacto,
      costoDelivery: costoTxt,
      mesa,
      pedido,
      venta,
    });
  }, [username, items, tipoComprobante, clienteDocumento, clienteNombre, metodoPago, montos, esDelivery, deliveryDireccion, deliveryReferencia, deliveryContacto, costoTxt, mesa, pedido, venta]);

  // Un pedido guardado puede traer precios viejos: manda la carta de hoy
  useEffect(() => {
    if (!carta) return;
    const actual = new Map(carta.map((p) => [p.id, p]));
    setItems((prev) => {
      const alDia = prev.map((i) => {
        const p = actual.get(i.productId);
        if (!p) return i;
        // Un sabor que ya no se ofrece se quita, y el pedido pide elegirlo otra vez
        const sabores = p.sabores ? (i.sabores || []).filter((s) => p.sabores!.opciones.some((o) => o.nombre === s)) : undefined;
        const precio = precioCon(p, sabores);
        return precio !== i.precio || p.nombre !== i.producto || sabores?.length !== i.sabores?.length ? { ...i, precio, producto: p.nombre, sabores } : i;
      });
      return alDia.some((x, n) => x !== prev[n]) ? alDia : prev;
    });
  }, [carta]);

  // Busca automáticamente el nombre (DNI, boleta) o razón social (RUC, factura)
  // apenas el documento alcanza su longitud completa. El servidor recuerda a los
  // clientes ya buscados y usa el token de ApisPerú, que nunca llega aquí.
  useEffect(() => {
    const doc = clienteDocumento;
    const esDni = tipoComprobante !== 'factura';
    const longitudEsperada = esDni ? 8 : 11;

    if (doc.length !== longitudEsperada) {
      ultimoDocConsultado.current = '';
      setBuscandoCliente(false);
      return;
    }
    if (ultimoDocConsultado.current === doc) return;
    ultimoDocConsultado.current = doc;

    let cancelado = false;

    (async () => {
      setBuscandoCliente(true);
      try {
        const nombre = esDni ? (await consultarDni(doc).unwrap()).nombre : (await consultarRuc(doc).unwrap()).razonSocial;
        if (!cancelado) setClienteNombre(nombre);
      } catch (e: any) {
        if (!cancelado) toast(mensajeError(e), 'err');
        ultimoDocConsultado.current = '';
      } finally {
        if (!cancelado) setBuscandoCliente(false);
      }
    })();

    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clienteDocumento, tipoComprobante]);

  const costoDelivery = esDelivery ? redondear(Number(costoTxt) || 0) : 0;
  const total = useMemo(() => redondear(items.reduce((s, i) => s + i.precio * i.cantidad, costoDelivery)), [items, costoDelivery]);

  const pagos = METODOS_MIXTO.map((metodo) => ({ metodo, monto: redondear(Number(montos[metodo]) || 0) })).filter((p) => p.monto > 0);
  const falta = redondear(total - pagos.reduce((s, p) => s + p.monto, 0));

  const cantidadTotal = items.reduce((s, i) => s + i.cantidad, 0);
  const enPedido = useMemo(() => {
    const n: Record<string, number> = {};
    for (const i of items) n[i.productId] = (n[i.productId] || 0) + i.cantidad;
    return n;
  }, [items]);
  // Pizza que se está armando; con `idx`, se cambian los sabores de una línea del pedido
  const [armando, setArmando] = useState<{ producto: Producto; idx?: number } | null>(null);
  const configDe = (i: VentaItem) => carta?.find((p) => p.id === i.productId)?.sabores;
  const incompleto = items.find((i) => {
    const c = configDe(i);
    return c && !cabenSabores(i.sabores?.length || 0, c);
  });

  // La carta: agrupada por pizza y separada por categoría. Al buscar, se busca en toda la carta.
  const secciones = useMemo(() => {
    const palabras = normalizar(search).split(/\s+/).filter(Boolean);
    const visibles = productos.filter((p) =>
      palabras.length ? palabras.every((w) => normalizar(p.nombre).includes(w)) : !categoria || p.categoryId === categoria,
    );
    const grupos = agruparCarta(visibles);
    const conocidas = new Set(categorias.map((c) => c.id));
    return [
      ...categorias.map((c) => ({ id: c.id, titulo: `${c.icon} ${c.nombre}`, grupos: grupos.filter((g) => g.categoryId === c.id) })),
      { id: 'otros', titulo: 'Otros', grupos: grupos.filter((g) => !conocidas.has(g.categoryId)) },
    ].filter((x) => x.grupos.length > 0);
  }, [productos, categorias, categoria, search]);

  const catNombre = (categoryId?: string) => categorias.find((c) => c.id === categoryId);

  const agregar = (p: Producto, sabores?: string[]) => {
    const nuevo: VentaItem = { productId: p.id, producto: p.nombre, precio: precioCon(p, sabores), categoryId: p.categoryId, categoria: catNombre(p.categoryId)?.nombre, cantidad: 1, sabores };
    const clave = claveItem(nuevo);
    setItems((prev) => (prev.some((i) => claveItem(i) === clave) ? prev.map((i) => (claveItem(i) === clave ? { ...i, cantidad: i.cantidad + 1 } : i)) : [...prev, nuevo]));
  };
  const addProducto = (p: Producto) => (p.sabores ? setArmando({ producto: p }) : agregar(p));
  const cambiarSabores = (p: Producto, idx: number, sabores: string[]) =>
    setItems((prev) => {
      const linea = { ...prev[idx], sabores, precio: precioCon(p, sabores) };
      // Si quedó igual a otra línea, se juntan
      const igual = prev.findIndex((i, n) => n !== idx && claveItem(i) === claveItem(linea));
      if (igual < 0) return prev.map((i, n) => (n === idx ? linea : i));
      return prev.map((i, n) => (n === igual ? { ...i, cantidad: i.cantidad + linea.cantidad } : i)).filter((_, n) => n !== idx);
    });

  const changeCantidad = (idx: number, cantidad: number) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, cantidad: Math.max(1, cantidad) } : it)));
  };

  const removeItem = (idx: number) => setItems((prev) => prev.filter((_, i) => i !== idx));
  const vaciar = () => {
    setSearch('');
    setItems([]);
    setClienteDocumento('');
    setClienteNombre('');
    setDeliveryDireccion('');
    setDeliveryContacto('');
    setCostoTxt('');
    setEsDelivery(false);
    setMetodoPago('efectivo');
    setMontos({});
    setTipoComprobante('boleta');
    setMesa('');
    setDeliveryReferencia('');
    setPedido(null);
    setVenta(null);
  };
  const cerrarVenta = () => {
    if (ventaLista?.cambios) navigate('/ventas');
    setVentaLista(null);
  };
  const limpiarConAviso = () => {
    if (venta) {
      if (!confirm(`¿Dejar de editar ${venta.numero}? Quedará como estaba.`)) return;
      vaciar();
      navigate('/ventas');
    } else if (pedido) {
      const donde = esMozo ? 'Mis pedidos' : 'los pedidos por aceptar';
      if (confirm(`¿Dejar de editar este pedido? Seguirá en ${donde} como estaba.`)) vaciar();
    } else if (confirm('¿Quitar todos los productos del pedido?')) setItems([]);
  };

  /** `enviar` solo aplica al mozo: mandarlo a caja o guardarlo para después. */
  const procesarVenta = async (enviar = true) => {
    if (items.length === 0) {
      toast('Agrega al menos un producto al pedido', 'err');
      return;
    }
    if (incompleto) {
      toast(`Elige los sabores de ${incompleto.producto}`, 'err');
      return;
    }
    if (esDelivery && !deliveryDireccion.trim()) {
      toast('Ingresa la dirección de delivery', 'err');
      return;
    }
    // El mozo puede no saberlo: entonces lo pone caja al aceptar
    if (esDelivery && !esMozo && !costoTxt.trim()) {
      toast('Ingresa el costo del delivery (0 si es gratis)', 'err');
      return;
    }
    if (tipoComprobante === 'factura' && (clienteDocumento.length !== 11 || !clienteNombre.trim())) {
      toast('Para la factura ingresa el RUC (11 dígitos) y la razón social', 'err');
      return;
    }
    if (tipoComprobante === 'simple' && !clienteNombre.trim()) {
      toast('Ingresa un nombre de referencia para el pedido simple', 'err');
      return;
    }
    if (metodoPago === 'mixto' && (pagos.length < 2 || falta !== 0)) {
      toast(pagos.length < 2 ? 'Reparte el pago en al menos dos métodos' : 'Los montos del pago mixto no suman el total', 'err');
      return;
    }
    try {
      const data = {
        tipoComprobante,
        metodoPago,
        pagos: metodoPago === 'mixto' ? pagos : undefined,
        delivery: esDelivery,
        costoDelivery: esDelivery && costoTxt.trim() ? costoDelivery : undefined,
        deliveryDireccion: esDelivery ? deliveryDireccion : undefined,
        deliveryReferencia: esDelivery ? deliveryReferencia || undefined : undefined,
        deliveryContacto: esDelivery ? deliveryContacto : undefined,
        clienteDocumento: clienteDocumento || undefined,
        clienteNombre: clienteNombre || undefined,
        items: paraEnviar(items),
        total,
        mesa: mesa.trim(),
      };
      if (esMozo) {
        await guardarPedido({ id: pedido?.id, data: { ...data, enviar } }).unwrap();
        toast(enviar ? 'Pedido enviado a caja' : 'Pedido guardado en Mis pedidos');
      } else if (venta) {
        const res = await editarVenta({ id: venta.id, data }).unwrap();
        setVentaLista({ ...res.venta, cambios: res.cambios });
      } else {
        const res = pedido ? await aceptarPedido({ id: pedido.id, data }).unwrap() : await createVenta(data).unwrap();
        setVentaLista(res.venta);
      }
      cerrarPedido();
      vaciar();
    } catch (e: any) {
      toast((esMozo || venta ? 'No se pudo guardar el pedido: ' : 'Error al procesar la venta: ') + mensajeError(e), 'err');
    }
  };

  const m = (n: number) => `${currency} ${n.toFixed(2)}`;
  const rotuloNombre = { boleta: 'Nombre del cliente', factura: 'Razón social', simple: 'Nombre de referencia' }[tipoComprobante];

  return (
    <div className="tablet:grid tablet:grid-cols-[minmax(0,1fr)_21rem] pc:grid-cols-[minmax(0,1fr)_26rem] tablet:gap-4 pc:gap-6 tablet:items-start">
      {/* ── Carta ── */}
      <section aria-label="Carta" className={items.length > 0 ? 'pb-20 tablet:pb-0' : ''}>
        <div className="sticky bajo:static z-30 top-[calc(3.75rem+env(safe-area-inset-top))] -mx-4 px-4 -mt-4 pt-4 sm:-mt-5 sm:pt-5 pb-3 bg-slate-50 tablet:mr-0 tablet:pr-0 space-y-2.5">
          <div className="relative">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              type="search"
              enterKeyHint="search"
              aria-label="Buscar en la carta"
              placeholder="Buscar en la carta"
              className={`${campo} pl-10 pr-11 [&::-webkit-search-cancel-button]:hidden`}
            />
            {search && (
              <BotonIcono label="Borrar búsqueda" onClick={() => setSearch('')} className="absolute right-0 top-0">
                <X size={18} />
              </BotonIcono>
            )}
          </div>
          {!search && (
            <div role="group" aria-label="Categorías" className="flex gap-2 overflow-x-auto sin-scrollbar -mx-4 px-4 tablet:mr-0 tablet:pr-0">
              {[{ id: '', nombre: 'Todo', icon: '' }, ...categorias].map((c) => (
                <button
                  key={c.id}
                  aria-pressed={categoria === c.id}
                  onClick={() => {
                    setCategoria(c.id);
                    window.scrollTo(0, 0);
                  }}
                  className={`shrink-0 min-h-10 px-3.5 rounded-full text-sm font-semibold border transition-colors ${
                    categoria === c.id ? 'bg-tinta text-sobre-tinta border-tinta' : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {c.icon} {c.nombre.replace(/^Pizzas\s+/i, '')}
                </button>
              ))}
            </div>
          )}
        </div>

        {cargandoCarta ? (
          <Spinner label="Cargando la carta..." />
        ) : errorCarta ? (
          <div className="text-center py-10 space-y-3">
            <p className="text-sm text-slate-600">No se pudo cargar la carta. Revisa la conexión.</p>
            <Boton variante="secundario" onClick={recargarCarta}>
              Reintentar
            </Boton>
          </div>
        ) : secciones.length === 0 ? (
          <Vacio>{search ? `No hay productos que coincidan con “${search}”` : 'Esta categoría todavía no tiene productos'}</Vacio>
        ) : (
          secciones.map((x) => (
            <div key={x.id} className="mb-5">
              <h3 className="text-[15px] font-bold text-slate-800 mb-2">{x.titulo}</h3>
              <div className="grid gap-2.5 grid-cols-[repeat(auto-fill,minmax(min(100%,18.5rem),1fr))]">
                {x.grupos.map((g) => (
                  <TarjetaCarta key={g.clave} grupo={g} enPedido={enPedido} onAgregar={addProducto} />
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      {/* Resumen siempre a la vista en celular */}
      {items.length > 0 && (
        <button
          onClick={abrirPedido}
          className="tablet:hidden fixed z-40 inset-x-3 bottom-[calc(var(--barra)+0.6rem)] min-h-14 pl-4 pr-3 rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-900/25 flex items-center gap-3 active:bg-emerald-700"
        >
          <span key={cantidadTotal} className="hoja min-w-7 h-7 px-1.5 rounded-lg bg-white text-emerald-700 text-sm font-extrabold inline-flex items-center justify-center">
            {cantidadTotal}
          </span>
          <span className="font-bold">Ver pedido</span>
          <span className="ml-auto font-extrabold text-lg">{m(total)}</span>
          <ChevronRight size={20} />
        </button>
      )}

      {/* ── Pedido: pantalla completa en celular, columna fija en tablet y PC ── */}
      <section
        aria-label="Pedido"
        className={`${pedidoAbierto ? 'hoja flex' : 'hidden'} fixed inset-0 z-50 bg-white flex-col
          tablet:flex tablet:animate-none tablet:sticky tablet:inset-auto tablet:z-auto tablet:top-[calc(4.75rem+env(safe-area-inset-top))] tablet:h-[calc(100dvh-var(--barra)-5.75rem)] tablet:rounded-2xl tablet:border tablet:border-slate-200 tablet:overflow-hidden`}
      >
        <header className="flex items-center gap-1 px-2 tablet:pl-4 h-14 border-b border-slate-200 shrink-0 box-content pt-[env(safe-area-inset-top)] tablet:pt-0">
          <BotonIcono label="Volver a la carta" onClick={cerrarPedido} className="tablet:hidden">
            <ArrowLeft size={22} />
          </BotonIcono>
          <h2 className="font-extrabold text-slate-900 min-w-0 truncate">
            {venta ? `Editar ${venta.numero}` : !pedido ? 'Pedido actual' : esMozo ? 'Editar pedido' : `Pedido de ${pedido.mozo}${mesa ? `, ${mesa}` : ''}`}
          </h2>
          {(items.length > 0 || pedido || venta) && (
            <button onClick={limpiarConAviso} className="ml-auto min-h-11 px-3 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50">
              {pedido || venta ? 'Soltar' : 'Limpiar'}
            </button>
          )}
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain">
          {items.length === 0 ? (
            <div className="text-center px-6 py-12 text-slate-500">
              <ShoppingBasket size={36} strokeWidth={1.5} className="mx-auto mb-3 text-slate-400" />
              <p className="text-sm">Toca un producto de la carta para agregarlo.</p>
            </div>
          ) : (
            <ul className="px-4 divide-y divide-slate-100">
              {items.map((item, idx) => (
                <li key={claveItem(item)} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold text-slate-800 text-sm leading-snug">{item.producto}</p>
                    <span className="font-bold text-slate-900 text-sm whitespace-nowrap">{m(item.precio * item.cantidad)}</span>
                  </div>
                  {(item.sabores || configDe(item)) && (
                    <button
                      onClick={() => {
                        const producto = carta?.find((p) => p.id === item.productId);
                        if (producto?.sabores) setArmando({ producto, idx });
                      }}
                      aria-label={`Cambiar los sabores de ${item.producto}`}
                      className={`min-h-9 mt-1 flex items-center gap-1.5 text-left text-[13px] font-semibold ${item === incompleto ? 'text-red-600' : 'text-amber-800'}`}
                    >
                      <Blend size={15} className="shrink-0" /> {item === incompleto ? 'Falta elegir los sabores' : porciones(item.sabores).join(', ')}
                    </button>
                  )}
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-xs text-slate-500">{m(item.precio)} c/u</span>
                    <div className="flex items-center">
                      <BotonIcono label={`Quitar ${item.producto}`} tono="rojo" onClick={() => removeItem(idx)}>
                        <Trash2 size={18} />
                      </BotonIcono>
                      <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden">
                        <BotonIcono label="Uno menos" disabled={item.cantidad <= 1} onClick={() => changeCantidad(idx, item.cantidad - 1)} className="rounded-none">
                          <Minus size={18} />
                        </BotonIcono>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          aria-label={`Cantidad de ${item.producto}`}
                          value={item.cantidad}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => changeCantidad(idx, parseInt(e.target.value) || 1)}
                          className="w-10 h-11 bg-transparent text-center text-sm font-bold focus:outline-none focus:bg-blue-50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <BotonIcono label="Uno más" onClick={() => changeCantidad(idx, item.cantidad + 1)} className="rounded-none">
                          <Plus size={18} />
                        </BotonIcono>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="p-4 space-y-5 border-t border-slate-200 bg-slate-50">
            <label className="block">
              <span className={etiqueta}>Mesa o referencia (sale en cocina)</span>
              <input value={mesa} onChange={(e) => setMesa(e.target.value)} maxLength={60} autoComplete="off" placeholder="Ej.: Mesa 4" className={campo} />
            </label>
            <div className="space-y-2">
              <span className={etiqueta}>Entrega</span>
              <Opciones
                label="Entrega"
                llenar
                valor={esDelivery ? 'delivery' : 'local'}
                onChange={(v) => setEsDelivery(v === 'delivery')}
                opciones={[
                  { id: 'local', texto: <><Store size={17} /> En local</> },
                  { id: 'delivery', texto: <><Bike size={17} /> Delivery</> },
                ]}
              />
              {esDelivery && (
                <>
                  <input
                    value={deliveryDireccion}
                    onChange={(e) => setDeliveryDireccion(e.target.value)}
                    aria-label="Dirección de entrega"
                    placeholder="Dirección de entrega"
                    autoComplete="off"
                    className={campo}
                  />
                  <input
                    value={deliveryContacto}
                    onChange={(e) => setDeliveryContacto(e.target.value)}
                    type="tel"
                    aria-label="Teléfono de contacto"
                    placeholder="Teléfono de contacto"
                    autoComplete="off"
                    className={campo}
                  />
                  <label className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-slate-600 shrink-0">Costo del delivery</span>
                    <input value={costoTxt} onChange={(e) => setCostoTxt(e.target.value)} type="number" inputMode="decimal" min="0" max="500" step="0.5" placeholder={esMozo ? 'Si no sabes, déjalo vacío' : '0.00'} className={campo} />
                  </label>
                </>
              )}
            </div>

            <div className="space-y-2">
              <span className={etiqueta}>Comprobante</span>
              {venta ? (
                <p className="text-sm text-slate-700">{nombreComprobante(tipoComprobante)}, con el mismo número</p>
              ) : (
                <Opciones
                  label="Comprobante"
                  llenar
                  valor={tipoComprobante}
                  onChange={(t) => {
                    setTipoComprobante(t);
                    if (t === 'simple') setClienteDocumento('');
                  }}
                  opciones={[
                    { id: 'boleta', texto: 'Boleta' },
                    { id: 'factura', texto: 'Factura' },
                    { id: 'simple', texto: 'Pedido simple' },
                  ]}
                />
              )}
              {tipoComprobante !== 'simple' && <div className="relative">
                <input
                  value={clienteDocumento}
                  onChange={(e) => setClienteDocumento(e.target.value.replace(/\D/g, ''))}
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label={tipoComprobante === 'boleta' ? 'DNI del cliente' : 'RUC del cliente'}
                  placeholder={tipoComprobante === 'boleta' ? 'DNI (8 dígitos, opcional)' : 'RUC (11 dígitos)'}
                  maxLength={tipoComprobante === 'boleta' ? 8 : 11}
                  className={campo}
                />
                {buscandoCliente && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-600 bg-white pl-2">Buscando...</span>}
              </div>}
              <input
                value={clienteNombre}
                onChange={(e) => setClienteNombre(e.target.value)}
                autoComplete="off"
                aria-label={rotuloNombre}
                placeholder={rotuloNombre}
                className={campo}
              />
            </div>

            {venta ? (
              <p className="text-sm text-slate-600">El pago se confirma al guardar. Si ya había pagado, solo quedará pendiente lo que agregues.</p>
            ) : <div>
              <span className={etiqueta}>{esMozo ? 'Pago (caja lo confirma)' : '¿Cómo va a pagar?'}</span>
              <div role="group" aria-label="Pago" className="grid grid-cols-6 gap-2">
                {METODOS_PAGO.map((x, i) => (
                  <button
                    key={x.id}
                    aria-pressed={metodoPago === x.id}
                    onClick={() => setMetodoPago(x.id)}
                    className={`${i < 3 ? 'col-span-2' : 'col-span-3'} min-h-11 rounded-xl border text-sm font-semibold transition-colors ${
                      metodoPago === x.id ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {x.label}
                  </button>
                ))}
              </div>
              {metodoPago === 'mixto' && (
                <div className="mt-3 space-y-2">
                  {METODOS_MIXTO.map((k) => (
                    <label key={k} className="flex items-center gap-3 text-sm font-medium text-slate-700">
                      <span className="w-16">{nombreMetodo(k)}</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.10"
                        placeholder="0.00"
                        value={montos[k] || ''}
                        onChange={(e) => setMontos({ ...montos, [k]: e.target.value })}
                        className={`${campo} flex-1 min-w-0 text-right`}
                      />
                    </label>
                  ))}
                  <p className={`text-sm font-semibold text-right ${falta === 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                    {falta === 0 ? 'Los montos cuadran con el total' : falta > 0 ? `Falta ${m(falta)}` : `Sobra ${m(-falta)}`}
                  </p>
                </div>
              )}
            </div>}
          </div>
        </div>

        <footer className="shrink-0 border-t border-slate-200 bg-white p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] tablet:pb-3 bajo:flex bajo:items-center bajo:gap-5">
          <div className="flex items-baseline justify-between gap-3 px-1 mb-2 bajo:mb-0 bajo:shrink-0">
            <span className="text-sm font-semibold text-slate-600">
              Total
              {costoDelivery > 0 && <span className="block text-xs font-normal text-slate-500">Incluye {m(costoDelivery)} de delivery</span>}
            </span>
            <span className="text-2xl font-extrabold text-slate-900">{m(total)}</span>
          </div>
          <div className="flex gap-2 w-full">
            {esMozo && (
              <Boton variante="secundario" onClick={() => procesarVenta(false)} disabled={guardando || items.length === 0} className="min-h-12">
                Guardar
              </Boton>
            )}
            <Boton variante="cobrar" onClick={() => procesarVenta()} disabled={guardando || items.length === 0} className="flex-1 min-h-12 text-base">
              {guardando ? 'Procesando...' : esMozo ? <><Send size={18} /> Enviar a caja</> : venta ? 'Guardar cambios' : pedido ? 'Aceptar pedido' : 'Procesar venta'}
            </Boton>
          </div>
        </footer>
      </section>

      {armando && (
        <ElegirSabores
          producto={armando.producto}
          inicial={armando.idx === undefined ? undefined : items[armando.idx]?.sabores}
          moneda={currency}
          onClose={() => setArmando(null)}
          onListo={(sabores) => {
            if (armando.idx === undefined) agregar(armando.producto, sabores);
            else cambiarSabores(armando.producto, armando.idx, sabores);
            setArmando(null);
          }}
        />
      )}
      <VentaDetalle venta={ventaLista} onClose={cerrarVenta} recienCreada siguiente={ventaLista?.cambios && { texto: 'Volver a Ventas', ir: cerrarVenta }} />
    </div>
  );
}

/** Una pizza con todos sus tamaños: cada toque agrega una unidad. */
function TarjetaCarta({ grupo, enPedido, onAgregar }: { grupo: GrupoCarta; enPedido: Record<string, number>; onAgregar: (p: Producto) => void }) {
  const unico = grupo.opciones.length === 1;
  const sabores = grupo.opciones.flatMap((o) => o.producto.sabores || []);
  return (
    <div className={`${tarjeta} p-3 ${sabores.length ? '!border-amber-400' : ''} ${unico ? 'flex items-center justify-between gap-3' : ''}`}>
      <p className={`font-bold text-slate-800 text-[15px] leading-tight ${unico ? '' : 'mb-2'}`}>
        {grupo.nombre}
        {unico && grupo.opciones[0].tamano && <span className="block text-xs font-medium text-slate-500 mt-0.5">{grupo.opciones[0].tamano}</span>}
        {sabores.length > 0 && (
          <span className="flex items-center gap-1 text-xs font-semibold text-amber-800 mt-1">
            <Blend size={14} /> Elige {cuantosSabores(...sabores)}
          </span>
        )}
      </p>
      <div className={unico ? 'shrink-0' : `grid ${columnas(grupo)} gap-1.5`}>
        {grupo.opciones.map(({ tamano, producto: p }) => {
          const n = enPedido[p.id] || 0;
          return (
            <button
              key={p.id}
              onClick={() => onAgregar(p)}
              aria-label={`Agregar ${p.nombre}, ${p.precio.toFixed(2)}${n ? `, ${n} en el pedido` : ''}`}
              className={`relative rounded-xl border min-h-12 px-1 transition-colors active:scale-95 ${unico ? 'min-w-20' : 'w-full'} ${
                n ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-400'
              }`}
            >
              {!unico && <span className="block text-[11px] leading-tight font-medium opacity-80">{tamano}</span>}
              <span className="block text-sm font-extrabold leading-tight">{p.precio.toFixed(2)}</span>
              {n > 0 && (
                <span className="absolute -top-2 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center">{n}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
