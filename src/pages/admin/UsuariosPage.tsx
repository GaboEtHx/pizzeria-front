import { useState } from 'react';
import {
  useCreateUsuarioMutation,
  useDeleteUsuarioMutation,
  useDesvincularMutation,
  useGetConexionesQuery,
  useGetUsuariosQuery,
  useUpdateUsuarioMutation,
} from '../../services/api';
import { Crown, HandPlatter, Pencil, Plus, Send, ShieldCheck, Store, Unlink, UserX, type LucideIcon } from 'lucide-react';
import { Boton, BotonIcono, Cargando, Titulo, TituloVentana, campo, etiqueta, tarjeta } from '../../components/ui';
import { Modal } from '../../components/Modal';
import { useConfirmar } from '../../components/Confirmar';
import { mensajeError } from '../../utils/formato';
import { useToast } from '../../components/Toast';
import type { Rol, Usuario } from '../../types';

const ROLES: Record<Rol, { label: string; hace: string; icono: LucideIcon; clase: string }> = {
  mozo: { label: 'Mozo', hace: 'Toma pedidos y los manda a caja', icono: HandPlatter, clase: 'bg-albahaca text-white' },
  cajero: { label: 'Cajero', hace: 'Vende, cobra y acepta pedidos', icono: Store, clase: 'bg-marca text-white' },
  jefe: { label: 'Jefe', hace: 'Ve los números y cierra la caja', icono: Crown, clase: 'bg-sol text-sobre-sol' },
  admin: { label: 'Administrador', hace: 'Maneja la carta, los usuarios y los ajustes', icono: ShieldCheck, clase: 'bg-red-600 text-white' },
};

const CLAVE_MIN = 10;

export default function UsuariosPage() {
  const { data: usuarios = [], isLoading } = useGetUsuariosQuery();
  const [createUsuario] = useCreateUsuarioMutation();
  const [updateUsuario, { isLoading: guardando }] = useUpdateUsuarioMutation();
  const [deleteUsuario] = useDeleteUsuarioMutation();
  const { data: conectados = [] } = useGetConexionesQuery();
  const [desvincular, { isLoading: quitando }] = useDesvincularMutation();
  const toast = useToast();
  const confirmar = useConfirmar();

  const [modal, setModal] = useState<{ editing?: Usuario } | null>(null);
  const [nombre, setNombre] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<Rol>('cajero');
  const [activo, setActivo] = useState(true);

  const openNuevo = () => {
    setNombre('');
    setUsername('');
    setPassword('');
    setRol('cajero');
    setActivo(true);
    setModal({});
  };

  const openEditar = (u: Usuario) => {
    setNombre(u.nombre);
    setUsername(u.username);
    setPassword('');
    setRol(u.rol);
    setActivo(u.activo);
    setModal({ editing: u });
  };

  const guardar = async () => {
    if (!nombre.trim()) return toast('El nombre es obligatorio', 'err');
    if (password && password.length < CLAVE_MIN) return toast(`La contraseña debe tener al menos ${CLAVE_MIN} caracteres`, 'err');
    try {
      if (modal?.editing) {
        await updateUsuario({ id: modal.editing.id, data: { nombre, rol, activo, password: password || undefined } }).unwrap();
        toast(`✅ Usuario "${nombre}" actualizado`);
      } else {
        if (!username.trim() || !password) return toast('Completa usuario y contraseña', 'err');
        await createUsuario({ nombre, username, password, rol }).unwrap();
        toast(`✅ Usuario "${nombre}" creado`);
      }
      setModal(null);
    } catch (e: any) {
      toast('Error: ' + mensajeError(e), 'err');
    }
  };

  const eliminar = async (u: Usuario) => {
    if (!(await confirmar(`¿Desactivar a "${u.nombre}"? No podrá entrar al sistema.`, { si: 'Desactivar', peligro: true }))) return;
    try {
      await deleteUsuario(u.id).unwrap();
      toast(`Usuario "${u.nombre}" desactivado`);
    } catch (e: any) {
      toast('Error: ' + mensajeError(e), 'err');
    }
  };

  if (isLoading) return <Cargando label="Cargando usuarios..." />;

  const cambiarBot = async (u: Usuario) => {
    const botPedidos = !u.botPedidos;
    try {
      await updateUsuario({ id: u.id, data: { nombre: u.nombre, rol: u.rol, botPedidos } }).unwrap();
      toast(botPedidos ? `${u.nombre} ya puede conectar su Telegram y pasar pedidos` : `${u.nombre} ya no puede usar el bot`);
    } catch (e) {
      toast('Error: ' + mensajeError(e), 'err');
    }
  };
  const quitarTelegram = async (u?: Usuario) => {
    const pregunta = u
      ? `¿Desvincular el Telegram de ${u.nombre}? El bot dejará de aceptarle pedidos hasta que lo conecte otra vez.`
      : `¿Desvincular los ${conectados.length} Telegram conectados? Cada persona tendrá que conectar el suyo otra vez.`;
    if (!(await confirmar(pregunta, { si: 'Desvincular', peligro: true }))) return;
    try {
      await desvincular(u?.id).unwrap();
      toast(u ? `Telegram de ${u.nombre} desvinculado` : 'Todos los Telegram quedaron desvinculados');
    } catch (e) {
      toast('Error: ' + mensajeError(e), 'err');
    }
  };
  const botDe = (u: Usuario) => (
    <div className="mt-3 pt-2 border-t border-slate-200 flex flex-wrap items-center gap-x-3 min-h-[3.25rem]">
      <Send size={17} className="text-slate-600 shrink-0" />
      {u.rol === 'admin' || u.rol === 'jefe' ? (
        <span className="text-sm text-slate-700 flex-1">Siempre puede pasar pedidos por Telegram</span>
      ) : (
        <label className={`flex-1 flex items-center justify-between gap-3 min-h-11 text-sm font-semibold ${u.activo ? 'text-slate-800 cursor-pointer' : 'text-slate-500'}`}>
          Pasa pedidos por Telegram
          <input type="checkbox" role="switch" className="interruptor" checked={!!u.botPedidos} disabled={!u.activo || guardando} onChange={() => cambiarBot(u)} aria-label={`${u.nombre} puede pasar pedidos por Telegram`} />
        </label>
      )}
      {conectados.includes(u.id) && (
        <button onClick={() => quitarTelegram(u)} disabled={quitando} aria-label={`Desvincular el Telegram de ${u.nombre}`} className="min-h-11 inline-flex items-center gap-1.5 text-sm font-bold text-red-600">
          <Unlink size={15} /> Desvincular
        </button>
      )}
    </div>
  );

  return (
    <div>
      <Titulo
        detalle="Cada persona entra con su propio usuario y contraseña"
        acciones={
          <Boton onClick={openNuevo} className="flex-1">
            <Plus size={18} /> Nuevo usuario
          </Boton>
        }
      >
        Usuarios
      </Titulo>

      <ul className="grid sm:grid-cols-2 pc:grid-cols-3 gap-3">
        {usuarios.map((u) => {
          const r = ROLES[u.rol];
          return (
            <li key={u.id} className={`${tarjeta} p-4 pb-2`}>
              <div className="flex items-start gap-3">
                <span aria-hidden="true" className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${u.activo ? r.clase : 'bg-slate-200 text-slate-500'}`}>
                  <r.icono size={22} />
                </span>
                <div className="flex-1 min-w-0">
                  <p className={`font-extrabold text-base leading-tight ${u.activo ? 'text-slate-900' : 'text-slate-500'}`}>{u.nombre}</p>
                  <p className="text-sm text-slate-600 break-all">{u.username}</p>
                  <p className="text-sm font-bold mt-1 flex items-center gap-2 text-slate-800">
                    {r.label}
                    <span className={`inline-flex items-center gap-1.5 ${u.activo ? 'text-albahaca-texto' : 'text-slate-500'}`}>
                      <span className={`w-2 h-2 rounded-full ${u.activo ? 'bg-albahaca' : 'bg-slate-400'}`} />
                      {u.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 -mr-2 -mt-1.5">
                  <BotonIcono label={`Editar a ${u.nombre}`} tono="azul" onClick={() => openEditar(u)}>
                    <Pencil size={18} />
                  </BotonIcono>
                  <BotonIcono label={`Desactivar a ${u.nombre}`} tono="rojo" disabled={!u.activo} onClick={() => eliminar(u)}>
                    <UserX size={18} />
                  </BotonIcono>
                </div>
              </div>
              {botDe(u)}
            </li>
          );
        })}
      </ul>

      {conectados.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-sm text-slate-600">
            {conectados.length === 1 ? '1 usuario tiene' : `${conectados.length} usuarios tienen`} su Telegram conectado con el bot.
          </p>
          <Boton variante="peligro" onClick={() => quitarTelegram()} disabled={quitando}>
            <Unlink size={17} /> Desvincular todos
          </Boton>
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)}>
        <TituloVentana onClose={() => setModal(null)}>{modal?.editing ? 'Editar usuario' : 'Nuevo usuario'}</TituloVentana>
        <div className="space-y-4">
          <label className="block">
            <span className={etiqueta}>Nombre completo</span>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} className={campo} />
          </label>
          {modal?.editing ? (
            <div>
              <label className={etiqueta}>Usuario</label>
              <div className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold bg-slate-100 text-slate-700">{username}</div>
            </div>
          ) : (
            <label className="block">
              <span className={etiqueta}>Nombre de usuario</span>
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" autoCorrect="off" placeholder="Ej: maria.garcia o DNI" className={campo} />
            </label>
          )}
          <label className="block">
            <span className={etiqueta}>
              {modal?.editing ? 'Nueva contraseña (opcional)' : 'Contraseña'}
            </span>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              autoComplete="new-password"
              placeholder={modal?.editing ? `Vacío para no cambiar, o mínimo ${CLAVE_MIN} caracteres` : `Mínimo ${CLAVE_MIN} caracteres`}
              className={campo}
            />
          </label>
          <div>
            <span className={etiqueta}>¿Qué va a hacer?</span>
            <div role="group" aria-label="Rol" className="grid gap-1.5">
              {(Object.keys(ROLES) as Rol[]).map((id) => {
                const r = ROLES[id];
                return (
                  <button key={id} type="button" aria-pressed={rol === id} onClick={() => setRol(id)} className={`ancho flex items-center gap-3 p-2 rounded-xl border-2 text-left ${rol === id ? 'border-marca bg-marca-suave' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                    <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${r.clase}`}><r.icono size={18} /></span>
                    <span className="leading-tight">
                      <span className="block text-sm font-extrabold text-slate-900">{r.label}</span>
                      <span className="block text-[13px] text-slate-700">{r.hace}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {modal?.editing && (
            <label className="flex items-center justify-between gap-3 min-h-11 cursor-pointer">
              <span className="text-sm font-bold text-slate-700">{activo ? 'Activo: puede entrar al sistema' : 'Inactivo: no puede entrar al sistema'}</span>
              <input type="checkbox" role="switch" aria-label="Activo" className="interruptor" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
            </label>
          )}
        </div>
        <div className="flex gap-3 mt-6">
          <Boton variante="secundario" onClick={() => setModal(null)} className="flex-1">
            Cancelar
          </Boton>
          <Boton onClick={guardar} className="flex-1">
            {modal?.editing ? 'Guardar cambios' : 'Crear usuario'}
          </Boton>
        </div>
      </Modal>
    </div>
  );
}
