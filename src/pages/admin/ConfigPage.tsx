import { useEffect, useState } from 'react';
import { useGetConfigQuery, useGetTokensApiQuery, useSetConfigMutation, useSetTokensApiMutation } from '../../services/api';
import { CheckCircle2, ClipboardList, FileText, KeyRound, Receipt, Settings, TriangleAlert } from 'lucide-react';
import { Aviso, Boton, Cargando, Opciones, Titulo, campo, etiqueta, tarjeta } from '../../components/ui';
import { mensajeError } from '../../utils/formato';
import { useToast } from '../../components/Toast';
import type { ComprobanteCfg, SistemaCfg, TipoComprobante } from '../../types';

type Seccion = TipoComprobante | 'sistema' | 'apis';

const DEFAULT_COMP: ComprobanteCfg = { ruc: '', razonSocial: '', direccion: '', telefono: '', email: '', serie: '', correlativo: 1, leyenda: '' };
const DEFAULT_SIS: SistemaCfg = { pdfFolder: '', autoPrint: false, printerName: '', currency: 'S/', igv: 18 };

export default function ConfigPage() {
  const [seccion, setSeccion] = useState<Seccion>('boleta');

  return (
    <div>
      <Titulo>Configuración</Titulo>
      <div className="mb-4 sm:w-fit max-w-full">
        <Opciones
          label="Sección"
          valor={seccion}
          onChange={setSeccion}
          opciones={[
            { id: 'boleta', texto: <><Receipt size={17} /> Boleta</> },
            { id: 'factura', texto: <><FileText size={17} /> Factura</> },
            { id: 'simple', texto: <><ClipboardList size={17} /> Pedido simple</> },
            { id: 'sistema', texto: <><Settings size={17} /> Sistema</> },
            { id: 'apis', texto: <><KeyRound size={17} /> DNI/RUC</> },
          ]}
        />
      </div>

      {seccion === 'boleta' && <ComprobanteForm tipo="boleta" />}
      {seccion === 'factura' && <ComprobanteForm tipo="factura" />}
      {seccion === 'simple' && <ComprobanteForm tipo="simple" />}
      {seccion === 'sistema' && <SistemaForm />}
      {seccion === 'apis' && <ApisForm />}
    </div>
  );
}

function ComprobanteForm({ tipo }: { tipo: TipoComprobante }) {
  const { data, isLoading } = useGetConfigQuery(tipo);
  const [setConfig, { isLoading: saving }] = useSetConfigMutation();
  const toast = useToast();
  const [form, setForm] = useState<ComprobanteCfg>(DEFAULT_COMP);

  useEffect(() => {
    if (data) setForm({ ...DEFAULT_COMP, ...data });
  }, [data]);

  if (isLoading) return <Cargando label="Cargando..." />;

  const field = (key: keyof ComprobanteCfg, label: string, type = 'text', inputMode?: 'numeric') => (
    <label className="block">
      <span className={etiqueta}>{label}</span>
      <input
        type={type}
        inputMode={inputMode}
        value={form[key] as any}
        onChange={(e) => setForm({ ...form, [key]: type === 'number' ? Number(e.target.value) : e.target.value })}
        className={campo}
      />
    </label>
  );

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_20rem] gap-4 items-start max-w-5xl">
    <div className={`${tarjeta} p-4 sm:p-5`}>
      <h3 className="text-base font-extrabold text-slate-900 mb-4">Datos de {{ boleta: 'Boleta', factura: 'Factura', simple: 'Pedido simple' }[tipo]}</h3>
      {tipo === 'simple' && <p className="text-sm text-slate-600 -mt-2 mb-4">Es de control interno: no se envía a SUNAT. El nombre, la dirección, el teléfono y la leyenda salen de Boleta.</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {tipo !== 'simple' && (
          <>
            {field('ruc', 'RUC', 'text', 'numeric')}
            {field('razonSocial', 'Razón Social')}
            {field('direccion', 'Dirección')}
            {field('telefono', 'Teléfono', 'tel')}
            {field('email', 'Correo', 'email')}
          </>
        )}
        {field('serie', 'Serie')}
        {field('correlativo', 'Próximo correlativo', 'number', 'numeric')}
      </div>
      {tipo !== 'simple' && <label className="block mt-4">
        <span className={etiqueta}>Leyenda del comprobante</span>
        <textarea
          value={form.leyenda}
          onChange={(e) => setForm({ ...form, leyenda: e.target.value })}
          rows={2}
          className={campo}
        />
      </label>}
      <Boton
        onClick={async () => {
          try {
            await setConfig({ tipo, data: form }).unwrap();
            toast('✅ Configuración guardada');
          } catch (e: any) {
            toast('No se pudo guardar: ' + mensajeError(e), 'err');
          }
        }}
        disabled={saving}
        className="mt-5 w-full sm:w-auto"
      >
        {saving ? 'Guardando...' : 'Guardar cambios'}
      </Boton>
    </div>
    <VistaPrevia tipo={tipo} form={form} />
    </div>
  );
}

/** Cómo sale el papel con lo que se va escribiendo. Los productos son de ejemplo. */
function VistaPrevia({ tipo, form }: { tipo: TipoComprobante; form: ComprobanteCfg }) {
  const { data: boleta } = useGetConfigQuery('boleta');
  const { data: sistema } = useGetConfigQuery('sistema');
  const d: ComprobanteCfg = tipo === 'simple' ? { ...DEFAULT_COMP, ...boleta, ruc: '', email: '' } : form;
  const moneda = sistema?.currency || 'S/';
  return (
    <aside aria-label="Vista previa" className="lg:sticky lg:top-5">
      <p className="text-sm font-bold text-slate-700 mb-2">Así va quedando (ejemplo)</p>
      <div className="corte-abajo bg-white text-[#102048] dark:bg-[#f4f6fb] rounded-t-xl px-5 pt-5 pb-7 text-[13px] leading-snug text-center [overflow-wrap:anywhere]">
        <p className="font-extrabold text-base">{d.razonSocial || 'Razón social'}</p>
        {d.ruc && <p>RUC {d.ruc}</p>}
        {d.direccion && <p>{d.direccion}</p>}
        {d.telefono && <p>Tel. {d.telefono}</p>}
        {d.email && <p>{d.email}</p>}
        <p className="font-extrabold mt-3">{{ boleta: 'Boleta de venta', factura: 'Factura', simple: 'Pedido simple' }[tipo]}</p>
        <p key={`${form.serie}${form.correlativo}`} className="salta font-extrabold text-lg">{form.serie || '----'}-{String(form.correlativo || 0).padStart(6, '0')}</p>
        <div className="border-y border-dashed border-[#102048]/40 my-3 py-2 font-semibold">
          <p className="flex justify-between gap-2"><span>1 Pizza Americana Grande</span><span>40.00</span></p>
          <p className="flex justify-between gap-2 font-extrabold text-base mt-1"><span>Total</span><span>{moneda} 40.00</span></p>
        </div>
        {d.leyenda && <p className="whitespace-pre-wrap">{d.leyenda}</p>}
      </div>
    </aside>
  );
}

function SistemaForm() {
  const { data, isLoading } = useGetConfigQuery('sistema');
  const [setConfig, { isLoading: saving }] = useSetConfigMutation();
  const toast = useToast();
  const [form, setForm] = useState<SistemaCfg>(DEFAULT_SIS);

  useEffect(() => {
    if (data) setForm({ ...DEFAULT_SIS, ...data });
  }, [data]);

  if (isLoading) return <Cargando label="Cargando..." />;

  return (
    <div className={`${tarjeta} p-4 sm:p-5 max-w-xl`}>
      <h3 className="text-base font-extrabold text-slate-900 mb-4">Configuración General</h3>
      <div className="space-y-4">
        <label className="block">
          <span className={etiqueta}>Moneda</span>
          <input
            value={form.currency}
            onChange={(e) => setForm({ ...form, currency: e.target.value })}
            className={campo}
          />
        </label>
        <label className="block">
          <span className={etiqueta}>IGV (%)</span>
          <input
            type="number"
            inputMode="decimal"
            value={form.igv}
            onChange={(e) => setForm({ ...form, igv: Number(e.target.value) })}
            className={campo}
          />
        </label>
      </div>
      <p className="text-sm text-slate-600 mt-4">
        La selección de impresora y carpeta de comprobantes se gestiona desde el sistema operativo al desplegar en un
        equipo específico (no aplica en un despliegue web general).
      </p>
      <Boton
        onClick={async () => {
          try {
            await setConfig({ tipo: 'sistema', data: form }).unwrap();
            toast('✅ Configuración guardada');
          } catch (e: any) {
            toast('No se pudo guardar: ' + mensajeError(e), 'err');
          }
        }}
        disabled={saving}
        className="mt-5 w-full sm:w-auto"
      >
        {saving ? 'Guardando...' : 'Guardar cambios'}
      </Boton>
    </div>
  );
}

function ApisForm() {
  const { data, isLoading } = useGetTokensApiQuery();
  const [guardarToken, { isLoading: saving }] = useSetTokensApiMutation();
  const toast = useToast();
  const [token, setToken] = useState('');

  if (isLoading) return <Cargando label="Cargando..." />;

  return (
    <div className={`${tarjeta} p-4 sm:p-5 max-w-xl`}>
      <h3 className="text-base font-extrabold text-slate-900 mb-2">Token de ApisPerú (DNI/RUC)</h3>
      <p className="text-sm text-slate-600 mb-4">
        Se usa para la búsqueda automática de clientes por DNI o RUC al registrar una venta. Por seguridad se guarda en el
        servidor y no se vuelve a mostrar.
      </p>
      <Aviso tono={data?.configurado ? 'verde' : 'amarillo'} icono={data?.configurado ? CheckCircle2 : TriangleAlert} className="mb-4 font-semibold">
        {data?.configurado ? 'Ya hay un token guardado' : 'Todavía no hay un token'}
      </Aviso>
      <input
        value={token}
        onChange={(e) => setToken(e.target.value)}
        type="password"
        placeholder={data?.configurado ? 'Pega uno nuevo para reemplazarlo' : 'Pega el token de ApisPerú'}
        className={campo}
        aria-label="Token de ApisPerú"
        autoComplete="new-password"
      />
      <Boton
        onClick={async () => {
          try {
            await guardarToken(token.trim()).unwrap();
            setToken('');
            toast('✅ Token guardado');
          } catch (e: any) {
            toast('No se pudo guardar: ' + mensajeError(e), 'err');
          }
        }}
        disabled={saving || !token.trim()}
        className="mt-5 w-full sm:w-auto"
      >
        {saving ? 'Guardando...' : 'Guardar token'}
      </Boton>
    </div>
  );
}
