import { useState } from 'react';
import {
  useCreateUsuarioMutation,
  useDeleteUsuarioMutation,
  useDesvincularMutation,
  useGetConexionesQuery,
  useGetUsuariosQuery,
  useUpdateUsuarioMutation,
} from '../../services/api';
import { Pencil, Plus, Trash2, Unlink } from 'lucide-react';
import { Boton, BotonIcono, Titulo, campo, etiqueta, tarjeta } from '../../components/ui';
import { useCabeTabla } from '../../utils/pantalla';
import { Modal, Spinner } from '../../components/Modal';
import { mensajeError } from '../../utils/formato';
import { useToast } from '../../components/Toast';
import type { Rol, Usuario } from '../../types';

const ROL_BADGE: Record<Rol, { bg: string; label: string }> = {
  admin: { bg: 'bg-red-50 text-red-700 border-red-200', label: 'Administrador' },
  jefe: { bg: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Jefe' },
  cajero: { bg: 'bg-blue-50 text-blue-700 border-blue-200', label: 'Cajero' },
  mozo: { bg: 'bg-emerald-50 text-emerald-700 border-slate-200', label: 'Mozo' },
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

  const [modal, setModal] = useState<{ editing?: Usuario } | null>(null);
  const [nombre, setNombre] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<Rol>('cajero');
  const [activo, setActivo] = useState(true);
  const cabeTabla = useCabeTabla();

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
    if (!confirm(`¿Desactivar a "${u.nombre}"? No podrá entrar al sistema.`)) return;
    try {
      await deleteUsuario(u.id).unwrap();
      toast(`Usuario "${u.nombre}" desactivado`);
    } catch (e: any) {
      toast('Error: ' + mensajeError(e), 'err');
    }
  };

  if (isLoading) return <Spinner label="Cargando usuarios..." />;

  const rolDe = (u: Usuario) => (
    <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-md border ${ROL_BADGE[u.rol].bg}`}>{ROL_BADGE[u.rol].label}</span>
  );
  const estadoDe = (u: Usuario) => (
    <span className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${u.activo ? 'text-emerald-700' : 'text-slate-500'}`}>
      <span className={`w-2 h-2 rounded-full ${u.activo ? 'bg-emerald-500' : 'bg-slate-400'}`} />
      {u.activo ? 'Activo' : 'Inactivo'}
    </span>
  );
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
    if (!confirm(pregunta)) return;
    try {
      await desvincular(u?.id).unwrap();
      toast(u ? `Telegram de ${u.nombre} desvinculado` : 'Todos los Telegram quedaron desvinculados');
    } catch (e) {
      toast('Error: ' + mensajeError(e), 'err');
    }
  };
  const botDe = (u: Usuario) => (
    <div className="flex flex-wrap items-center gap-x-3">
      {permisoBot(u)}
      {conectados.includes(u.id) && (
        <button onClick={() => quitarTelegram(u)} disabled={quitando} aria-label={`Desvincular el Telegram de ${u.nombre}`} className="min-h-11 inline-flex items-center gap-1.5 text-[13px] font-semibold text-red-600">
          <Unlink size={15} /> Desvincular
        </button>
      )}
    </div>
  );
  const permisoBot = (u: Usuario) =>
    u.rol === 'admin' || u.rol === 'jefe' ? (
      <span className="text-[13px] text-slate-500">Siempre puede</span>
    ) : (
      <label className={`inline-flex items-center gap-2 min-h-11 text-[13px] font-semibold ${u.activo ? 'text-slate-700 cursor-pointer' : 'text-slate-400'}`}>
        <input
          type="checkbox"
          className="w-5 h-5"
          checked={!!u.botPedidos}
          disabled={!u.activo || guardando}
          onChange={() => cambiarBot(u)}
          aria-label={`${u.nombre} puede pasar pedidos por Telegram`}
        />
        {u.botPedidos ? 'Autorizado' : 'No autorizado'}
      </label>
    );
  const acciones = (u: Usuario) => (
    <div className="flex shrink-0">
      <BotonIcono label={`Editar a ${u.nombre}`} tono="azul" onClick={() => openEditar(u)}>
        <Pencil size={18} />
      </BotonIcono>
      <BotonIcono label={`Desactivar a ${u.nombre}`} tono="rojo" disabled={!u.activo} onClick={() => eliminar(u)}>
        <Trash2 size={18} />
      </BotonIcono>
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

      {cabeTabla ? (
        <div className={`${tarjeta} overflow-x-auto`}>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs text-slate-600">
                <th className="px-4 py-3 font-semibold">Nombre</th>
                <th className="px-4 py-3 font-semibold">Usuario</th>
                <th className="px-4 py-3 font-semibold">Rol</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 font-semibold">Pedidos por Telegram</th>
                <th className="px-4 py-3 font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id} className="border-b border-slate-100 last:border-0 hover:bg-realce">
                  <td className="px-4 py-2 font-semibold text-slate-800">{u.nombre}</td>
                  <td className="px-4 py-2 text-slate-600">{u.username}</td>
                  <td className="px-4 py-2">{rolDe(u)}</td>
                  <td className="px-4 py-2">{estadoDe(u)}</td>
                  <td className="px-4 py-1">{botDe(u)}</td>
                  <td className="px-2 py-1">{acciones(u)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className={`${tarjeta} divide-y divide-slate-100`}>
          {usuarios.map((u) => (
            <li key={u.id} className="flex items-center gap-2 pl-4 pr-1 py-3">
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-800 text-sm">{u.nombre}</p>
                <p className="text-[13px] text-slate-500 mb-1.5 break-all">{u.username}</p>
                <div className="flex items-center gap-3">
                  {rolDe(u)}
                  {estadoDe(u)}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[13px] text-slate-500">Pedidos por Telegram:</span>
                  {botDe(u)}
                </div>
              </div>
              {acciones(u)}
            </li>
          ))}
        </ul>
      )}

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
        <h3 className="text-lg font-bold text-slate-800 mb-5">{modal?.editing ? 'Editar usuario' : 'Nuevo usuario'}</h3>
        <div className="space-y-4">
          <label className="block">
            <span className={etiqueta}>Nombre completo</span>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} className={campo} />
          </label>
          {modal?.editing ? (
            <div>
              <label className={etiqueta}>Usuario</label>
              <div className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm bg-slate-50 font-mono text-slate-500">{username}</div>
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
          <label className="block">
            <span className={etiqueta}>Rol</span>
            <select value={rol} onChange={(e) => setRol(e.target.value as Rol)} className={campo}>
              <option value="cajero">Cajero</option>
              <option value="mozo">Mozo</option>
              <option value="jefe">Jefe</option>
              <option value="admin">Administrador</option>
            </select>
          </label>
          {modal?.editing && (
            <label className="block">
              <span className={etiqueta}>Estado</span>
              <select value={activo ? '1' : '0'} onChange={(e) => setActivo(e.target.value === '1')} className={campo}>
                <option value="1">Activo</option>
                <option value="0">Inactivo</option>
              </select>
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
