import { useState } from 'react';
import { Copy, ExternalLink, Send, Unlink, X } from 'lucide-react';
import { useCodigoTelegramMutation, useDesconectarTelegramMutation, useGetTelegramQuery } from '../services/api';
import { mensajeError } from '../utils/formato';
import { Modal, Spinner } from './Modal';
import { useToast } from './Toast';
import { Boton, BotonIcono, etiqueta } from './ui';

/** Botón de la cabecera: conecta el Telegram de quien usa el sistema con el bot de pedidos de WhatsApp. */
export function ConectarTelegram() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <BotonIcono label="Pedidos de WhatsApp por Telegram" onClick={() => setAbierto(true)}>
        <Send size={18} />
      </BotonIcono>
      <Modal open={abierto} onClose={() => setAbierto(false)}>
        {abierto && <Contenido onClose={() => setAbierto(false)} />}
      </Modal>
    </>
  );
}

function Contenido({ onClose }: { onClose: () => void }) {
  // Consulta seguida: al pulsar "Iniciar" en Telegram, esta ventana se entera sola
  const { data, isLoading, isError } = useGetTelegramQuery(undefined, { pollingInterval: 4000, refetchOnMountOrArgChange: true });
  const [pedir, { data: codigo, isLoading: pidiendo }] = useCodigoTelegramMutation();
  const [desconectar, { isLoading: quitando }] = useDesconectarTelegramMutation();
  const toast = useToast();

  const copiar = async (texto: string, aviso: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      toast(aviso);
    } catch {
      toast('No se pudo copiar. Selecciona el texto y cópialo a mano', 'err');
    }
  };
  const generar = () =>
    pedir()
      .unwrap()
      .catch((e) => toast(mensajeError(e), 'err'));
  const quitar = () => {
    if (!confirm('¿Desconectar tu Telegram? El bot dejará de aceptar tus pedidos.')) return;
    desconectar()
      .unwrap()
      .then(() => toast('Telegram desconectado'))
      .catch((e) => toast(mensajeError(e), 'err'));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900">Pedidos de WhatsApp</h3>
          <p className="text-sm text-slate-500">Pega en el bot lo que escribió el cliente, aunque venga desordenado: lo ordena, te lo muestra y lo manda a caja.</p>
        </div>
        <BotonIcono label="Cerrar" onClick={onClose} className="-mr-2 -mt-1">
          <X size={20} />
        </BotonIcono>
      </div>
      {isLoading ? (
        <Spinner label="Consultando..." />
      ) : isError || !data ? (
        <p className="bg-red-50 text-red-800 rounded-xl px-3 py-2.5 text-sm font-semibold">No se pudo consultar el bot. Revisa la conexión.</p>
      ) : !data.autorizado ? (
        <p className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-3 py-2.5 text-sm">Todavía no estás autorizado a usar el bot. Pídele al administrador que te active en Usuarios.</p>
      ) : !data.activo ? (
        <p className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-3 py-2.5 text-sm">El bot todavía no está activo. El administrador debe poner su clave en el servidor.</p>
      ) : (
        <>
          {data.conectados > 0 ? (
            <div className="bg-emerald-50 text-emerald-800 rounded-xl px-3 py-2.5 text-sm font-semibold">Tu Telegram está conectado a @{data.bot}</div>
          ) : codigo ? (
            <div className="space-y-2">
              <a href={codigo.enlace} target="_blank" rel="noreferrer" className="w-full min-h-12 rounded-xl bg-blue-600 text-white font-bold inline-flex items-center justify-center gap-2">
                <ExternalLink size={18} /> Abrir el bot en este equipo
              </a>
              <p className="text-sm text-slate-600">
                Cuando se abra, pulsa <strong>Iniciar</strong>. Si tu Telegram está en otro celular, busca <strong>@{data.bot}</strong> y mándale esto:
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 min-w-0 break-all select-all bg-slate-100 text-slate-900 rounded-xl px-3 py-2.5 text-sm">{codigo.orden}</code>
                <BotonIcono label="Copiar código" onClick={() => copiar(codigo.orden, 'Código copiado')}>
                  <Copy size={18} />
                </BotonIcono>
              </div>
              <p className="text-xs text-slate-500">Es personal, sirve una vez y vence en {codigo.minutos} minutos.</p>
            </div>
          ) : (
            <Boton onClick={generar} disabled={pidiendo} className="w-full min-h-12">
              <Send size={18} /> Conectar mi Telegram
            </Boton>
          )}
          <div>
            <span className={etiqueta}>Mensaje para enviarle al cliente</span>
            <pre className="mt-1 whitespace-pre-wrap font-sans bg-slate-100 text-slate-800 rounded-xl px-3 py-2.5 text-sm">{data.plantilla}</pre>
            <Boton variante="secundario" onClick={() => copiar(data.plantilla, 'Mensaje copiado')} className="w-full mt-2">
              <Copy size={17} /> Copiar mensaje
            </Boton>
          </div>
          {data.conectados > 0 && (
            <Boton variante="peligro" onClick={quitar} disabled={quitando} className="w-full">
              <Unlink size={17} /> Desconectar mi Telegram
            </Boton>
          )}
        </>
      )}
    </div>
  );
}
