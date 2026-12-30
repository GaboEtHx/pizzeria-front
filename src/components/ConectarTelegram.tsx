import { useState } from 'react';
import { CheckCircle2, Copy, ExternalLink, Send, TriangleAlert, Unlink } from 'lucide-react';
import { useCodigoTelegramMutation, useDesconectarTelegramMutation, useGetTelegramQuery } from '../services/api';
import { mensajeError } from '../utils/formato';
import { Modal } from './Modal';
import { useConfirmar } from './Confirmar';
import { useToast } from './Toast';
import { Aviso, Boton, BotonIcono, Cargando, TituloVentana, etiqueta } from './ui';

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
  const confirmar = useConfirmar();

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
  const quitar = async () => {
    if (!(await confirmar('¿Desconectar tu Telegram? El bot dejará de aceptar tus pedidos.', { si: 'Desconectar', peligro: true }))) return;
    desconectar()
      .unwrap()
      .then(() => toast('Telegram desconectado'))
      .catch((e) => toast(mensajeError(e), 'err'));
  };

  return (
    <div className="space-y-4">
      <TituloVentana onClose={onClose} detalle="Pega en el bot lo que escribió el cliente, aunque venga desordenado: lo ordena, te lo muestra y lo manda a caja.">
        Pedidos de WhatsApp
      </TituloVentana>
      {isLoading ? (
        <Cargando label="Consultando..." />
      ) : isError || !data ? (
        <Aviso tono="rojo" icono={TriangleAlert}>No se pudo consultar el bot. Revisa la conexión.</Aviso>
      ) : !data.autorizado ? (
        <Aviso icono={TriangleAlert}>Todavía no estás autorizado a usar el bot. Pídele al administrador que te active en Usuarios.</Aviso>
      ) : !data.activo ? (
        <Aviso icono={TriangleAlert}>El bot todavía no está activo. El administrador debe poner su clave en el servidor.</Aviso>
      ) : (
        <>
          {data.conectados > 0 ? (
            <Aviso tono="verde" icono={CheckCircle2} className="font-semibold">Tu Telegram está conectado a @{data.bot}</Aviso>
          ) : codigo ? (
            <div className="space-y-2">
              <a href={codigo.enlace} target="_blank" rel="noreferrer" className="w-full min-h-12 rounded-xl tocable bg-marca text-white font-bold inline-flex items-center justify-center gap-2">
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
