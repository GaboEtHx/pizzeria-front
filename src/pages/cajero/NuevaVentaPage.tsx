import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Bike, Blend, Check, ChevronRight, HandPlatter, Hash, Minus, Phone, Plus, ReceiptText, Send, ShoppingBasket, Store, Trash2, UserRound, WifiOff, type LucideIcon } from 'lucide-react';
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
import { useConfirmar } from '../../components/Confirmar';
import { Dibujo } from '../../components/Dibujo';
import { useToast } from '../../components/Toast';
import { VentaDetalle } from '../../components/VentaDetalle';
import { Boton, BotonIcono, Buscador, Cargando, Categorias, Cuadre, ElegirMetodo, IconoMetodo, Monto, Opciones, Vacio, campo, etiqueta, tarjeta } from '../../components/ui';
import { volarAlPedido } from '../../utils/animar';
import { agruparCarta, columnas, normalizar, type GrupoCarta } from '../../utils/carta';
import { ElegirSabores } from '../../components/ElegirSabores';
import { cabenSabores, claveItem, cuantosSabores, paraEnviar, porciones, precioCon } from '../../utils/sabores';
import { guardarBorrador, leerBorrador } from '../../utils/borrador';
import { useBloquearScroll, useDosColumnas } from '../../utils/pantalla';
import { mensajeError, nombreComprobante, nombreMetodo, redondear } from '../../utils/formato';
import type { Categoria, Producto, TipoComprobante, Venta, VentaItem } from '../../types';

const METODOS_PAGO = ['efectivo', 'yape', 'plin', 'tarjeta', 'mixto'];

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
  const confirmar = useConfirmar();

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
  const limpiarConAviso = async () => {
    if (venta) {
      if (!(await confirmar(`¿Dejar de editar ${venta.numero}? Quedará como estaba.`, { si: 'Dejar de editar' }))) return;
      vaciar();
      navigate('/ventas');
    } else if (pedido) {
      const donde = esMozo ? 'Mis pedidos' : 'los pedidos por aceptar';
      if (await confirmar(`¿Dejar de editar este pedido? Seguirá en ${donde} como estaba.`, { si: 'Dejar de editar' })) vaciar();
    } else if (await confirmar('¿Quitar todos los productos del pedido?', { si: 'Quitar todos', peligro: true })) setItems([]);
  };

  // Solo visual: lleva a una parte del pedido y la resalta un momento
  const pedidoRef = useRef<HTMLElement>(null);
  const irA = (parte: 'productos' | 'mesa' | 'entrega' | 'comprobante' | 'pago') => {
    const el = pedidoRef.current?.querySelector<HTMLElement>(`[data-parte="${parte}"]`);
    if (!el) return;
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    el.classList.remove('destella');
    void el.offsetWidth; // reinicia la animación
    el.classList.add('destella');
  };
  // El producto recién tocado queda a la vista en la lista
  const antes = useRef<Map<string, number> | null>(null);
  const [recien, setRecien] = useState('');
  useEffect(() => {
    const ahora = new Map(items.map((i) => [claveItem(i), i.cantidad]));
    const cambio = antes.current && [...ahora].find(([k, n]) => n > (antes.current!.get(k) || 0));
    antes.current = ahora;
    setRecien(cambio ? cambio[0] : '');
    const lista = pedidoRef.current?.querySelector('[data-lista]');
    if (!items.length) lista?.scrollTo(0, 0);
    if (!cambio || !dosColumnas) return;
    const linea = [...(lista?.querySelectorAll<HTMLElement>('[data-linea]') || [])].find((l) => l.dataset.linea === cambio[0]);
    if (lista && linea) {
      const a = lista.getBoundingClientRect();
      const b = linea.getBoundingClientRect();
      if (b.top < a.top || b.bottom > a.bottom) lista.scrollBy({ top: b.top - a.top - 8, behavior: 'smooth' });
    }
  }, [items, dosColumnas]);

  /** `enviar` solo aplica al mozo: mandarlo a caja o guardarlo para después. */
  const procesarVenta = async (enviar = true) => {
    if (items.length === 0) {
      toast('Agrega al menos un producto al pedido', 'err');
      return;
    }
    if (incompleto) {
      toast(`Elige los sabores de ${incompleto.producto}`, 'err');
      irA('productos');
      return;
    }
    if (esDelivery && !deliveryDireccion.trim()) {
      toast('Ingresa la dirección de delivery', 'err');
      irA('entrega');
      return;
    }
    // El mozo puede no saberlo: entonces lo pone caja al aceptar
    if (esDelivery && !esMozo && !costoTxt.trim()) {
      toast('Ingresa el costo del delivery (0 si es gratis)', 'err');
      irA('entrega');
      return;
    }
    if (tipoComprobante === 'factura' && (clienteDocumento.length !== 11 || !clienteNombre.trim())) {
      toast('Para la factura ingresa el RUC (11 dígitos) y la razón social', 'err');
      irA('comprobante');
      return;
    }
    if (tipoComprobante === 'simple' && !clienteNombre.trim()) {
      toast('Ingresa un nombre de referencia para el pedido simple', 'err');
      irA('comprobante');
      return;
    }
    if (metodoPago === 'mixto' && (pagos.length < 2 || falta !== 0)) {
      toast(pagos.length < 2 ? 'Reparte el pago en al menos dos métodos' : 'Los montos del pago mixto no suman el total', 'err');
      irA('pago');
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

  const chip = 'shrink-0 min-h-9 px-2.5 rounded-lg bg-[#102048]/10 text-[13px] font-bold inline-flex items-center gap-1.5 max-w-[9.5rem]';

  return (
    <div className="tablet:grid tablet:grid-cols-[minmax(0,1fr)_21.5rem] pc:grid-cols-[minmax(0,1fr)_26rem] tablet:gap-4 pc:gap-5 tablet:items-start">
      {/* ── Carta ── */}
      <section aria-label="Carta" className={items.length > 0 ? 'pb-20 tablet:pb-0' : ''}>
        <div className="sticky bajo:static z-30 top-[var(--cabecera)] -mx-4 px-4 -mt-4 pt-4 sm:-mt-5 sm:pt-5 pb-3 bg-slate-50 tablet:mr-0 tablet:pr-0 space-y-2">
          <Buscador value={search} onChange={(e) => setSearch(e.target.value)} onBorrar={() => setSearch('')} aria-label="Buscar en la carta" placeholder="Buscar en la carta" />
          {!search && (
            <Categorias
              valor={categoria}
              categorias={categorias}
              onChange={(id) => {
                setCategoria(id);
                window.scrollTo(0, 0);
              }}
              className="-mx-4 px-4 tablet:mr-0 tablet:pr-0"
            />
          )}
        </div>

        {cargandoCarta ? (
          <Cargando label="Cargando la carta..." />
        ) : errorCarta ? (
          <Vacio icono={WifiOff} accion={<Boton variante="secundario" onClick={recargarCarta}>Reintentar</Boton>}>
            No se pudo cargar la carta. Revisa la conexión.
          </Vacio>
        ) : secciones.length === 0 ? (
          <Vacio>{search ? `No hay productos que coincidan con “${search}”` : 'Esta categoría todavía no tiene productos'}</Vacio>
        ) : (
          secciones.map((x) => (
            <div key={x.id} className="mb-5">
              <h3 className="font-titular text-lg text-slate-900 mb-2">{x.titulo}</h3>
              <div className="grid gap-2.5 grid-cols-[repeat(auto-fill,minmax(min(100%,18.5rem),1fr))]">
                {x.grupos.map((g) => (
                  <TarjetaCarta key={g.clave} grupo={g} categoria={catNombre(g.categoryId)} enPedido={enPedido} onAgregar={addProducto} />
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
          className="ancho entra tablet:hidden fixed z-40 inset-x-3 bottom-[calc(var(--barra)+0.6rem)] min-h-[3.75rem] pl-3 pr-3 rounded-2xl bg-sol text-sobre-sol shadow-xl shadow-black/25 flex items-center gap-3"
        >
          <span data-destino="pedido" key={cantidadTotal} className="salta min-w-9 h-9 px-2 rounded-xl bg-sobre-sol text-white font-titular text-lg inline-flex items-center justify-center">
            {cantidadTotal}
          </span>
          <span className="font-extrabold text-base">Ver pedido</span>
          <Monto n={total} moneda={currency} className="ml-auto text-xl" />
          <ChevronRight size={22} />
        </button>
      )}

      {/* ── Pedido: pantalla completa en celular, columna fija en tablet y PC ── */}
      <section
        ref={pedidoRef}
        aria-label="Pedido"
        className={`${pedidoAbierto ? 'hoja flex' : 'hidden'} fixed inset-0 z-50 bg-white flex-col
          tablet:flex tablet:animate-none tablet:sticky tablet:inset-auto tablet:z-auto tablet:top-[calc(var(--cabecera)+1rem)] tablet:h-[calc(100dvh-var(--barra)-var(--cabecera)-2rem)] tablet:rounded-2xl tablet:overflow-hidden tablet:shadow-lg tablet:shadow-[#102048]/10`}
      >
        <header className="flex items-center gap-1 px-2 tablet:pl-4 h-14 tablet:h-12 border-b border-slate-200 shrink-0 box-content pt-[env(safe-area-inset-top)] tablet:pt-0">
          <BotonIcono label="Volver a la carta" onClick={cerrarPedido} className="tablet:hidden">
            <ArrowLeft size={24} />
          </BotonIcono>
          <h2 className="font-titular text-xl text-slate-900 min-w-0 truncate">
            {venta ? `Editar ${venta.numero}` : !pedido ? 'Pedido actual' : esMozo ? 'Editar pedido' : `Pedido de ${pedido.mozo}${mesa ? `, ${mesa}` : ''}`}
          </h2>
          <span data-destino="pedido" key={cantidadTotal} className={`salta hidden tablet:inline-flex shrink-0 min-w-7 h-7 px-1.5 rounded-lg font-titular items-center justify-center ${cantidadTotal ? 'bg-sol text-sobre-sol' : 'bg-slate-100 text-slate-500'}`}>
            {cantidadTotal}
          </span>
          {(items.length > 0 || pedido || venta) && (
            <button onClick={limpiarConAviso} className="ml-auto shrink-0 min-h-11 px-3 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50">
              {pedido || venta ? 'Soltar' : 'Limpiar'}
            </button>
          )}
        </header>

        <div data-lista className="flex-1 overflow-y-auto overscroll-contain">
          {items.length === 0 ? (
            <div className="text-center px-6 py-7 text-slate-600">
              <span className="w-16 h-16 mx-auto mb-3 rounded-full bg-sol text-sobre-sol flex items-center justify-center">
                <ShoppingBasket size={28} />
              </span>
              <p className="text-sm font-medium">Toca un precio de la carta y aparecerá aquí.</p>
            </div>
          ) : (
            <ul data-parte="productos" className="px-4 divide-y divide-slate-100">
              {items.map((item, idx) => {
                const clave = claveItem(item);
                return (
                <li key={clave} data-linea={clave} className="py-2.5">
                  {/* La clave cambia con la cantidad: la línea destella cada vez que sube */}
                  <div key={recien === clave ? item.cantidad : 'x'} className={`-mx-2 px-2 rounded-lg ${recien === clave ? 'destella' : ''}`}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-bold text-slate-900 text-[15px] leading-snug">{item.producto}</p>
                    <span className="font-extrabold text-slate-900 text-[15px] whitespace-nowrap">{m(item.precio * item.cantidad)}</span>
                  </div>
                  {(item.sabores || configDe(item)) && (
                    <button
                      onClick={() => {
                        const producto = carta?.find((p) => p.id === item.productId);
                        if (producto?.sabores) setArmando({ producto, idx });
                      }}
                      aria-label={`Cambiar los sabores de ${item.producto}`}
                      className={`min-h-9 mt-1 px-2.5 rounded-lg flex items-center gap-1.5 text-left text-[13px] font-bold ${item === incompleto ? 'bg-red-50 text-red-700' : 'bg-sol-suave text-slate-800'}`}
                    >
                      <Blend size={15} className="shrink-0" /> {item === incompleto ? 'Falta elegir los sabores' : porciones(item.sabores).join(', ')}
                    </button>
                  )}
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[13px] text-slate-600">{m(item.precio)} c/u</span>
                    <div className="flex items-center gap-1">
                      <BotonIcono label={`Quitar ${item.producto}`} tono="rojo" onClick={() => removeItem(idx)}>
                        <Trash2 size={18} />
                      </BotonIcono>
                      <div className="flex items-center bg-slate-100 rounded-xl">
                        <BotonIcono label="Uno menos" disabled={item.cantidad <= 1} onClick={() => changeCantidad(idx, item.cantidad - 1)} className="!text-slate-800">
                          <Minus size={18} strokeWidth={2.6} />
                        </BotonIcono>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          aria-label={`Cantidad de ${item.producto}`}
                          value={item.cantidad}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => changeCantidad(idx, parseInt(e.target.value) || 1)}
                          className="w-9 h-11 bg-transparent text-center text-base font-extrabold text-slate-900 rounded-md focus:outline-none focus:bg-marca-suave [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <BotonIcono label="Uno más" onClick={() => changeCantidad(idx, item.cantidad + 1)} className="!text-white bg-marca hover:!bg-marca-fuerte">
                          <Plus size={18} strokeWidth={2.6} />
                        </BotonIcono>
                      </div>
                    </div>
                  </div>
                </li>
                );
              })}
            </ul>
          )}

          <div className="px-4 pt-3 pb-5 space-y-4 border-t border-slate-200">
            <label data-parte="mesa" className="block rounded-xl">
              <span className={etiqueta}>Mesa o referencia (sale en cocina)</span>
              <ConIcono icono={HandPlatter}>
                <input value={mesa} onChange={(e) => setMesa(e.target.value)} maxLength={60} autoComplete="off" placeholder="Ej.: Mesa 4" className={`${campo} pl-10`} />
              </ConIcono>
            </label>
            <div data-parte="entrega" className="space-y-2 rounded-xl">
              <span className={etiqueta}>¿Dónde lo recibe?</span>
              <Opciones
                label="Entrega"
                llenar
                valor={esDelivery ? 'delivery' : 'local'}
                onChange={(v) => setEsDelivery(v === 'delivery')}
                opciones={[
                  { id: 'local', texto: <><Store size={18} /> En local</> },
                  { id: 'delivery', texto: <><Bike size={18} /> Delivery</> },
                ]}
              />
              {esDelivery && (
                <div className="entra space-y-2">
                  <ConIcono icono={Bike}>
                    <input
                      value={deliveryDireccion}
                      onChange={(e) => setDeliveryDireccion(e.target.value)}
                      aria-label="Dirección de entrega"
                      placeholder="Dirección de entrega"
                      autoComplete="off"
                      className={`${campo} pl-10`}
                    />
                  </ConIcono>
                  <ConIcono icono={Phone}>
                    <input
                      value={deliveryContacto}
                      onChange={(e) => setDeliveryContacto(e.target.value)}
                      type="tel"
                      aria-label="Teléfono de contacto"
                      placeholder="Teléfono de contacto"
                      autoComplete="off"
                      className={`${campo} pl-10`}
                    />
                  </ConIcono>
                  <label className="flex items-center gap-3">
                    <span className="text-sm font-bold text-slate-700 shrink-0">Costo del delivery</span>
                    <input value={costoTxt} onChange={(e) => setCostoTxt(e.target.value)} type="number" inputMode="decimal" min="0" max="500" step="0.5" placeholder={esMozo ? 'Si no sabes, déjalo vacío' : '0.00'} className={campo} />
                  </label>
                </div>
              )}
            </div>

            <div data-parte="comprobante" className="space-y-2 rounded-xl">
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
              {tipoComprobante !== 'simple' && (
                <ConIcono icono={Hash}>
                  <input
                    value={clienteDocumento}
                    onChange={(e) => setClienteDocumento(e.target.value.replace(/\D/g, ''))}
                    inputMode="numeric"
                    autoComplete="off"
                    aria-label={tipoComprobante === 'boleta' ? 'DNI del cliente' : 'RUC del cliente'}
                    placeholder={tipoComprobante === 'boleta' ? 'DNI (8 dígitos, opcional)' : 'RUC (11 dígitos)'}
                    maxLength={tipoComprobante === 'boleta' ? 8 : 11}
                    className={`${campo} pl-10`}
                  />
                  {buscandoCliente ? (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] font-bold text-marca-texto bg-white pl-2">Buscando...</span>
                  ) : clienteDocumento ? (
                    // Cuántos dígitos van; el visto sale cuando está completo
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] font-bold text-slate-600">
                      {clienteDocumento.length === (tipoComprobante === 'boleta' ? 8 : 11) ? <Check size={20} strokeWidth={3} className="salta text-albahaca-texto" /> : `${clienteDocumento.length}/${tipoComprobante === 'boleta' ? 8 : 11}`}
                    </span>
                  ) : null}
                </ConIcono>
              )}
              <ConIcono icono={UserRound}>
                <input
                  value={clienteNombre}
                  onChange={(e) => setClienteNombre(e.target.value)}
                  autoComplete="off"
                  aria-label={rotuloNombre}
                  placeholder={rotuloNombre}
                  className={`${campo} pl-10`}
                />
              </ConIcono>
            </div>

            {venta ? (
              <p className="text-sm text-slate-600">El pago se confirma al guardar. Si ya había pagado, solo quedará pendiente lo que agregues.</p>
            ) : <div data-parte="pago" className="rounded-xl">
              <span className={etiqueta}>{esMozo ? 'Pago (caja lo confirma)' : '¿Cómo va a pagar?'}</span>
              <ElegirMetodo label="Pago" ids={METODOS_PAGO} valor={metodoPago} onChange={setMetodoPago} />
              {metodoPago === 'mixto' && (
                <div className="entra mt-3 space-y-2">
                  {METODOS_MIXTO.map((k) => (
                    <label key={k} className="flex items-center gap-2.5 text-sm font-bold text-slate-700">
                      <IconoMetodo id={k} />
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
                  <Cuadre falta={falta} total={total} m={m} />
                </div>
              )}
            </div>}
          </div>
        </div>

        <footer className="shrink-0 bg-sol text-sobre-sol corte-arriba -mt-2 relative z-10 px-3 pt-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] tablet:pb-3 bajo:flex bajo:items-center bajo:gap-5">
          <div className="min-w-0 bajo:shrink-0">
            {/* Lo elegido, de un vistazo: tocar lleva a esa parte */}
            <div role="group" aria-label="Resumen del pedido" className="flex gap-1.5 overflow-x-auto sin-scrollbar bajo:hidden">
              <button onClick={() => irA('mesa')} className={chip}><HandPlatter size={15} className="shrink-0" /><span className="truncate">{mesa.trim() || 'Sin mesa'}</span></button>
              <button onClick={() => irA('entrega')} className={chip}>{esDelivery ? <Bike size={15} /> : <Store size={15} />}{esDelivery ? 'Delivery' : 'Local'}</button>
              <button onClick={() => irA('comprobante')} className={chip}><ReceiptText size={15} />{{ boleta: 'Boleta', factura: 'Factura', simple: 'Simple' }[tipoComprobante]}</button>
              {!venta && <button onClick={() => irA('pago')} className={chip}>{nombreMetodo(metodoPago)}</button>}
            </div>
            <div className="flex items-center justify-between gap-3 px-1 my-1.5">
              <span className="text-[15px] font-extrabold">
                Total
                {costoDelivery > 0 && <span className="block text-xs font-semibold">Incluye {m(costoDelivery)} de delivery</span>}
              </span>
              <Monto n={total} moneda={currency} className="text-[2rem] leading-none" />
            </div>
          </div>
          <div className="flex gap-2 w-full">
            {esMozo && (
              <Boton variante="secundario" onClick={() => procesarVenta(false)} disabled={guardando || items.length === 0} className="min-h-[3.25rem]">
                Guardar
              </Boton>
            )}
            <Boton variante="cobrar" onClick={() => procesarVenta()} disabled={guardando || items.length === 0} className="ancho flex-1 min-h-[3.25rem] !text-[17px] disabled:!opacity-60">
              {guardando ? 'Procesando...' : esMozo ? <><Send size={20} /> Enviar a caja</> : <><Check size={22} strokeWidth={3} /> {venta ? 'Guardar cambios' : pedido ? 'Aceptar pedido' : 'Procesar venta'}</>}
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

function ConIcono({ icono: Icono, children }: { icono: LucideIcon; children: ReactNode }) {
  return (
    <span className="relative block">
      <Icono size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
      {children}
    </span>
  );
}

/** Una pizza con todos sus tamaños: cada toque agrega una unidad. */
function TarjetaCarta({ grupo, categoria, enPedido, onAgregar }: { grupo: GrupoCarta; categoria?: Categoria; enPedido: Record<string, number>; onAgregar: (p: Producto) => void }) {
  const caja = useRef<HTMLDivElement>(null);
  const unico = grupo.opciones.length === 1;
  const sabores = grupo.opciones.flatMap((o) => o.producto.sabores || []);
  const van = grupo.opciones.reduce((s, o) => s + (enPedido[o.producto.id] || 0), 0);
  return (
    <div ref={caja} className={`${tarjeta} p-2.5 pr-3 border-2 transition-colors ${van ? 'border-sol' : 'border-transparent'} ${unico ? 'flex items-center gap-2.5' : ''}`}>
      <div className={`flex items-center gap-2 min-w-0 ${unico ? 'flex-1' : 'mb-1.5'}`}>
        <Dibujo nombre={grupo.opciones[0].producto.nombre} categoria={categoria?.nombre} icono={categoria?.icon} />
        <p className="font-extrabold text-slate-900 text-base leading-tight min-w-0">
          {grupo.nombre}
          {unico && grupo.opciones[0].tamano && <span className="block text-[13px] font-semibold text-slate-600 mt-0.5">{grupo.opciones[0].tamano}</span>}
          {sabores.length > 0 && (
            <span className="flex items-center gap-1 text-[13px] font-bold text-marca-texto mt-0.5">
              <Blend size={14} /> Elige {cuantosSabores(...sabores)}
            </span>
          )}
        </p>
      </div>
      <div className={unico ? 'shrink-0' : `grid ${grupo.opciones.length === 2 ? 'grid-cols-2' : grupo.opciones.length === 3 ? 'grid-cols-3' : columnas(grupo)} gap-1.5`}>
        {grupo.opciones.map(({ tamano, producto: p }) => {
          const n = enPedido[p.id] || 0;
          return (
            <button
              key={p.id}
              onClick={() => {
                if (!p.sabores) volarAlPedido(caja.current?.querySelector('[data-dibujo]'));
                onAgregar(p);
              }}
              aria-label={`Agregar ${p.nombre}, ${p.precio.toFixed(2)}${n ? `, ${n} en el pedido` : ''}`}
              className={`relative rounded-xl min-h-[3.1rem] px-1 ${unico ? 'min-w-[5.25rem]' : 'w-full'} ${n ? 'bg-sol text-sobre-sol' : 'bg-marca-suave text-slate-900 [@media(hover:hover)]:hover:bg-marca [@media(hover:hover)]:hover:text-white'}`}
            >
              {!unico && <span className="block text-xs leading-tight font-semibold">{tamano}</span>}
              <span className="block text-base font-extrabold leading-tight">{p.precio.toFixed(2)}</span>
              {n > 0 && (
                <span key={n} className="salta absolute -top-2 -right-1.5 min-w-6 h-6 px-1 rounded-full ring-2 ring-sol bg-sobre-sol text-white text-[13px] font-extrabold flex items-center justify-center">{n}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
