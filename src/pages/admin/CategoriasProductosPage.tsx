import { useState } from 'react';
import {
  useCreateCategoriaMutation,
  useCreateProductoMutation,
  useDeleteCategoriaMutation,
  useDeleteProductoMutation,
  useGetCategoriasQuery,
  useGetConfigQuery,
  useGetProductosQuery,
  useUpdateProductoMutation,
} from '../../services/api';
import { Blend, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Boton, BotonIcono, Titulo, Vacio, campo, etiqueta, tarjeta } from '../../components/ui';
import { cuantosSabores, escribirOpciones, leerOpciones } from '../../utils/sabores';
import { normalizar } from '../../utils/carta';
import { Modal, Spinner } from '../../components/Modal';
import { mensajeError } from '../../utils/formato';
import { useToast } from '../../components/Toast';

const ICONOS = ['🍕', '⭐', '🍝', '🥤', '🍰', '🥗', '🍔', '🌮', '🍟', '🥙'];

/** Qué se descuenta en Cierre de caja al vender el producto. 'auto' solo existe al crear. */
const CONTROLES = [
  ['', 'Nada'],
  ['personal', 'Una tajada de masa grande (personal)'],
  ['pequena', 'Una masa pequeña'],
  ['mediana', 'Una masa mediana'],
  ['grande', 'Una masa grande'],
  ['extra_grande', 'Una masa grande y la gaseosa de regalo (extra grande)'],
  ['bebida', 'Una gaseosa o bebida'],
  ['bebida_promo', 'Gaseosa de regalo de las extra grandes (no se vende sola)'],
];

export default function CategoriasProductosPage() {
  const { data: categorias = [], isLoading: loadingCats } = useGetCategoriasQuery();
  const { data: productos = [], isLoading: loadingProds } = useGetProductosQuery();
  const { data: sistemaCfg } = useGetConfigQuery('sistema');
  const [createCategoria] = useCreateCategoriaMutation();
  const [deleteCategoria] = useDeleteCategoriaMutation();
  const [createProducto] = useCreateProductoMutation();
  const [updateProducto] = useUpdateProductoMutation();
  const [deleteProducto] = useDeleteProductoMutation();
  const toast = useToast();
  const currency = sistemaCfg?.currency || 'S/';

  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('');
  const [catModal, setCatModal] = useState(false);
  const [catNombre, setCatNombre] = useState('');
  const [catIcon, setCatIcon] = useState('🍕');

  const [prodModal, setProdModal] = useState<{ id?: string } | null>(null);
  const [prodNombre, setProdNombre] = useState('');
  const [prodPrecio, setProdPrecio] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState('');

  const [prodControl, setProdControl] = useState('auto');

  const [rango, setRango] = useState(''); // "minimo-maximo" de sabores; vacío = producto normal
  const [deLaCarta, setDeLaCarta] = useState(true);
  const [listaSabores, setListaSabores] = useState('');
  // Automático según la masa que gasta: así se sabe a qué tamaño mirar
  const tamanoSabores = ['pequena', 'mediana', 'grande', 'extra_grande'].includes(prodControl) ? prodControl : null;
  const automatico = deLaCarta && !!tamanoSabores;

  const openNuevoProducto = (categoryId?: string) => {
    setProdNombre('');
    setProdPrecio('');
    setProdCategoryId(categoryId || categorias[0]?.id || '');
    setProdControl('auto');
    setRango('');
    setDeLaCarta(true);
    setListaSabores('');
    setProdModal({});
  };

  const openEditarProducto = (p: (typeof productos)[number]) => {
    setProdNombre(p.nombre);
    setProdPrecio(String(p.precio));
    setProdCategoryId(p.categoryId);
    setProdControl(p.control || '');
    setRango(p.sabores ? `${p.sabores.minimo ?? p.sabores.cantidad}-${p.sabores.cantidad}` : '');
    setDeLaCarta(!p.sabores || !!p.sabores.tamano);
    setListaSabores(escribirOpciones(p.sabores?.opciones || []));
    setProdModal({ id: p.id });
  };

  const guardarCategoria = async () => {
    if (!catNombre.trim()) return toast('Ingresa un nombre', 'err');
    try {
      await createCategoria({ nombre: catNombre, icon: catIcon }).unwrap();
      toast('✅ Categoría creada');
      setCatModal(false);
      setCatNombre('');
    } catch (e: any) {
      toast('Error: ' + mensajeError(e), 'err');
    }
  };

  const guardarProducto = async () => {
    if (!prodNombre.trim() || !prodPrecio || !prodCategoryId) return toast('Completa todos los campos', 'err');
    const opciones = leerOpciones(listaSabores);
    if (rango && !automatico && opciones.length < 2) return toast('Escribe al menos dos sabores para elegir', 'err');
    const [minimo, cantidad] = rango.split('-').map(Number);
    try {
      const body = { nombre: prodNombre, precio: Number(prodPrecio), categoryId: prodCategoryId, control: prodControl === 'auto' ? undefined : prodControl || null, sabores: rango ? { minimo, cantidad, tamano: automatico ? tamanoSabores : null, opciones } : null };
      if (prodModal?.id) {
        await updateProducto({ id: prodModal.id, ...body }).unwrap();
        toast('✅ Producto actualizado');
      } else {
        await createProducto(body).unwrap();
        toast('✅ Producto creado');
      }
      setProdModal(null);
    } catch (e: any) {
      toast('Error: ' + mensajeError(e), 'err');
    }
  };

  const eliminar = async (pregunta: string, accion: () => Promise<unknown>, listo: string) => {
    if (!confirm(pregunta)) return;
    try {
      await accion();
      toast(listo);
    } catch (e: any) {
      toast('Error: ' + mensajeError(e), 'err');
    }
  };

  if (loadingCats || loadingProds) return <Spinner label="Cargando catálogo..." />;

  const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean);
  const secciones = categorias
    .filter((c) => palabras.length > 0 || !filtro || c.id === filtro)
    .map((cat) => ({
      cat,
      total: productos.filter((p) => p.categoryId === cat.id).length,
      prods: productos
        .filter((p) => p.categoryId === cat.id && palabras.every((w) => normalizar(p.nombre).includes(w)))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    }))
    .filter((x) => palabras.length === 0 || x.prods.length > 0);

  return (
    <div>
      <Titulo
        detalle={`${productos.length} productos en ${categorias.length} categorías`}
        acciones={
          <>
            <Boton variante="secundario" onClick={() => setCatModal(true)} className="flex-1">
              <Plus size={18} /> Categoría
            </Boton>
            <Boton onClick={() => openNuevoProducto(filtro)} className="flex-1">
              <Plus size={18} /> Producto
            </Boton>
          </>
        }
      >
        Categorías y productos
      </Titulo>

      <div className="relative mb-3">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          type="search"
          aria-label="Buscar producto"
          placeholder="Buscar producto"
          className={`${campo} pl-10`}
        />
      </div>
      {!busqueda && (
        <div role="group" aria-label="Categorías" className="flex gap-2 overflow-x-auto sin-scrollbar -mx-4 px-4 mb-4">
          {[{ id: '', nombre: 'Todo', icon: '' }, ...categorias].map((c) => (
            <button
              key={c.id}
              aria-pressed={filtro === c.id}
              onClick={() => setFiltro(c.id)}
              className={`shrink-0 min-h-10 px-3.5 rounded-full text-sm font-semibold border transition-colors ${
                filtro === c.id ? 'bg-tinta text-sobre-tinta border-tinta' : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              {c.icon} {c.nombre.replace(/^Pizzas\s+/i, '')}
            </button>
          ))}
        </div>
      )}

      {secciones.length === 0 && (
        <div className={tarjeta}>
          <Vacio>{busqueda ? `No hay productos que coincidan con “${busqueda}”` : 'Crea una categoría para empezar la carta'}</Vacio>
        </div>
      )}
      <div className="space-y-4">
        {secciones.map(({ cat, prods, total }) => (
          <div key={cat.id} className={`${tarjeta} overflow-hidden`}>
            <div className="flex items-center gap-1 pl-4 pr-1 py-1 border-b border-slate-200">
              <h3 className="font-bold text-slate-800 flex-1 min-w-0">
                {cat.icon} {cat.nombre} <span className="text-sm font-normal text-slate-500">({total})</span>
              </h3>
              <BotonIcono label={`Agregar producto a ${cat.nombre}`} tono="azul" onClick={() => openNuevoProducto(cat.id)}>
                <Plus size={20} />
              </BotonIcono>
              <BotonIcono
                label={`Eliminar categoría ${cat.nombre}`}
                tono="rojo"
                onClick={() =>
                  eliminar(
                    total ? `¿Eliminar "${cat.nombre}" y sus ${total} productos? No se puede deshacer.` : `¿Eliminar "${cat.nombre}"?`,
                    () => deleteCategoria(cat.id).unwrap(),
                    'Categoría eliminada',
                  )
                }
              >
                <Trash2 size={18} />
              </BotonIcono>
            </div>
            {prods.length === 0 ? (
              <Vacio>Sin productos en esta categoría</Vacio>
            ) : (
              <ul className="grid sm:grid-cols-2 pc:grid-cols-3 gap-px bg-slate-100 dark:bg-slate-50">
                {prods.map((p) => (
                  <li key={p.id} className="flex items-center bg-white pl-4 pr-1 py-1">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-800 leading-snug">{p.nombre}</p>
                      <p className="text-[13px] text-slate-600">
                        {currency} {p.precio.toFixed(2)}
                        {p.sabores && (
                          <span className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                            <Blend size={13} /> {cuantosSabores(p.sabores)}
                          </span>
                        )}
                      </p>
                    </div>
                    <BotonIcono label={`Editar ${p.nombre}`} tono="azul" onClick={() => openEditarProducto(p)}>
                      <Pencil size={17} />
                    </BotonIcono>
                    <BotonIcono
                      label={`Eliminar ${p.nombre}`}
                      tono="rojo"
                      onClick={() => eliminar(`¿Eliminar "${p.nombre}"?`, () => deleteProducto(p.id).unwrap(), 'Producto eliminado')}
                    >
                      <Trash2 size={17} />
                    </BotonIcono>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      {/* Modal nueva categoría */}
      <Modal open={catModal} onClose={() => setCatModal(false)}>
        <h3 className="text-lg font-bold text-slate-800 mb-4">Nueva categoría</h3>
        <input
          value={catNombre}
          onChange={(e) => setCatNombre(e.target.value)}
          aria-label="Nombre de la categoría"
          placeholder="Nombre de la categoría"
          className={`${campo} mb-3`}
        />
        <div className="flex flex-wrap gap-2 mb-5">
          {ICONOS.map((icon) => (
            <button
              key={icon}
              onClick={() => setCatIcon(icon)}
              className={`w-11 h-11 rounded-xl border-2 text-lg flex items-center justify-center ${
                catIcon === icon ? 'border-blue-500 bg-blue-50' : 'border-slate-200'
              }`}
            >
              {icon}
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          <Boton variante="secundario" onClick={() => setCatModal(false)} className="flex-1">
            Cancelar
          </Boton>
          <Boton onClick={guardarCategoria} className="flex-1">
            Crear
          </Boton>
        </div>
      </Modal>

      {/* Modal producto */}
      <Modal open={!!prodModal} onClose={() => setProdModal(null)}>
        <h3 className="text-lg font-bold text-slate-800 mb-4">{prodModal?.id ? 'Editar producto' : 'Nuevo producto'}</h3>
        <div className="space-y-3 mb-5">
          <input
            value={prodNombre}
            onChange={(e) => setProdNombre(e.target.value)}
            placeholder="Nombre del producto"
            aria-label="Nombre del producto"
            className={campo}
          />
          <input
            value={prodPrecio}
            onChange={(e) => setProdPrecio(e.target.value)}
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            placeholder={`Precio (${currency})`}
            aria-label="Precio del producto"
            className={campo}
          />
          <select
            value={prodCategoryId}
            aria-label="Categoría del producto"
            onChange={(e) => setProdCategoryId(e.target.value)}
            className={campo}
          >
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.nombre}
              </option>
            ))}
          </select>
          <label className="block">
            <span className={etiqueta}>Al venderlo se descuenta</span>
            <select value={prodControl} onChange={(e) => setProdControl(e.target.value)} className={campo}>
              {!prodModal?.id && <option value="auto">Automático, según nombre y categoría</option>}
              {CONTROLES.map(([id, texto]) => (
                <option key={id} value={id}>
                  {texto}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={etiqueta}>¿El cliente elige los sabores?</span>
            <select value={rango} onChange={(e) => setRango(e.target.value)} className={campo}>
              <option value="">No, es un producto normal</option>
              <option value="2-2">Sí, 2 sabores (mitad por mitad)</option>
              <option value="2-4">Sí, de 2 a 4 sabores</option>
              <option value="3-4">Sí, 3 o 4 sabores</option>
              <option value="4-4">Sí, 4 sabores exactos</option>
            </select>
          </label>
          {rango && tamanoSabores && (
            <label className="flex items-start gap-2.5 text-sm text-slate-700">
              <input type="checkbox" className="w-5 h-5 mt-0.5 shrink-0" checked={deLaCarta} onChange={(e) => setDeLaCarta(e.target.checked)} />
              <span>
                <span className="font-semibold">Tomar los sabores y precios de la carta.</span>{' '}
                {tamanoSabores === 'extra_grande' ? 'Ofrece todos los sabores, menos las extra grandes que ya vienen con cuatro.' : 'Se cobra el precio del sabor más caro en ese tamaño; si cambias un precio en la carta, aquí también cambia.'}
              </span>
            </label>
          )}
          {rango && !automatico && (
            <div>
              <label className="block">
                <span className={etiqueta}>Sabores para elegir, uno por línea ({leerOpciones(listaSabores).length})</span>
                <textarea value={listaSabores} onChange={(e) => setListaSabores(e.target.value)} rows={7} placeholder={'Americana\nHawaina\nBolognesa +2'} className={campo} />
              </label>
              <p className="text-xs text-slate-600 my-1.5">Si un sabor sube el precio, escribe cuánto: “Bolognesa +2”. Se cobra solo el recargo más alto de los elegidos.</p>
            </div>
          )}
        </div>
        <div className="flex gap-3">
          <Boton variante="secundario" onClick={() => setProdModal(null)} className="flex-1">
            Cancelar
          </Boton>
          <Boton onClick={guardarProducto} className="flex-1">
            Guardar
          </Boton>
        </div>
      </Modal>
    </div>
  );
}
