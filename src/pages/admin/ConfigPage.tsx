import { useEffect, useState } from 'react';
import { useGetConfigQuery, useGetTokensApiQuery, useSetConfigMutation, useSetTokensApiMutation } from '../../services/api';
import { ClipboardList, FileText, KeyRound, Receipt, Settings } from 'lucide-react';
import { Boton, Opciones, Titulo, campo, etiqueta, tarjeta } from '../../components/ui';
import { mensajeError } from '../../utils/formato';
import { Spinner } from '../../components/Modal';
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

  if (isLoading) return <Spinner label="Cargando..." />;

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
    <div className={`${tarjeta} p-4 sm:p-5 max-w-2xl`}>
      <h3 className="font-bold text-slate-800 mb-4">Datos de {{ boleta: 'Boleta', factura: 'Factura', simple: 'Pedido simple' }[tipo]}</h3>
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

  if (isLoading) return <Spinner label="Cargando..." />;

  return (
    <div className={`${tarjeta} p-4 sm:p-5 max-w-xl`}>
      <h3 className="font-bold text-slate-800 mb-4">Configuración General</h3>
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
      <p className="text-sm text-slate-500 mt-4">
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

  if (isLoading) return <Spinner label="Cargando..." />;

  return (
    <div className={`${tarjeta} p-4 sm:p-5 max-w-xl`}>
      <h3 className="font-bold text-slate-800 mb-2">Token de ApisPerú (DNI/RUC)</h3>
      <p className="text-sm text-slate-500 mb-4">
        Se usa para la búsqueda automática de clientes por DNI o RUC al registrar una venta. Por seguridad se guarda en el
        servidor y no se vuelve a mostrar.
      </p>
      <p className={`text-sm font-semibold mb-3 ${data?.configurado ? 'text-emerald-700' : 'text-amber-700'}`}>
        {data?.configurado ? 'Ya hay un token guardado' : 'Todavía no hay un token'}
      </p>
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
