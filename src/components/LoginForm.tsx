import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, TriangleAlert, UserRound } from 'lucide-react';
import { useAppDispatch } from '../app/hooks';
import { useLoginMutation } from '../services/api';
import { mensajeError } from '../utils/formato';
import { credentialsSet } from '../features/auth/authSlice';
import { Boton, BotonIcono, campo, etiqueta } from './ui';

export interface EstadoLogin {
  /** Letras escritas en el usuario */
  letras: number;
  clave: boolean;
  entrando: boolean;
  error: string;
}

/** Formulario de acceso. `onEstado` le cuenta a la página cómo va, para que la pizza acompañe. */
export function LoginForm({ onEstado }: { onEstado?: (e: EstadoLogin) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [login, { isLoading }] = useLoginMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [verClave, setVerClave] = useState(false);
  const clave = !!password;

  useEffect(() => onEstado?.({ letras: username.length, clave, entrando: isLoading, error }), [onEstado, username, clave, isLoading, error]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Ingresa tu nombre de usuario.');
      return;
    }
    setError('');
    try {
      const res = await login({ username, password }).unwrap();
      dispatch(credentialsSet({ token: res.token, role: res.role, nombre: res.nombre, username: res.username }));
      navigate('/', { replace: true });
    } catch (err: any) {
      setError(mensajeError(err));
    }
  };

  return (
    <form onSubmit={onSubmit} className="w-full max-w-sm">
      <h1 className="font-titular text-[2.1rem] leading-none text-slate-900">Entra a tu turno</h1>
      <p className="text-slate-600 text-[15px] mt-2 mb-6">Usa el usuario y la contraseña que te dio el administrador.</p>

      {error && (
        <div key={error} role="alert" className="sacude bg-red-50 text-red-800 rounded-xl px-3.5 py-3 mb-4 text-sm font-semibold flex items-start gap-2.5">
          <TriangleAlert size={18} className="shrink-0 mt-px" /> {error}
        </div>
      )}

      <div className="mb-4">
        <label htmlFor="login-usuario" className={etiqueta}>Usuario</label>
        <div className="relative">
          <UserRound size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
          <input
            id="login-usuario"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            className={`${campo} !min-h-[3.25rem] !pl-11 !text-base`}
          />
        </div>
      </div>

      <div className="mb-6">
        <label htmlFor="login-clave" className={etiqueta}>Contraseña</label>
        <div className="relative">
          <LockKeyhole size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
          <input
            id="login-clave"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type={verClave ? 'text' : 'password'}
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            className={`${campo} !min-h-[3.25rem] !pl-11 !pr-12 !text-base`}
          />
          <BotonIcono type="button" label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVerClave(!verClave)} className="absolute right-1 top-1">
            {verClave ? <EyeOff size={20} /> : <Eye size={20} />}
          </BotonIcono>
        </div>
      </div>

      <Boton type="submit" disabled={isLoading} className="ancho w-full !min-h-14 !text-lg">
        {isLoading ? 'Verificando...' : 'Entrar'}
      </Boton>

      {import.meta.env.VITE_USE_MOCKS !== 'false' && (
        <p className="mt-4 text-[13px] text-slate-600">
          <strong>Demo:</strong> admin/1234, jefe/5678, cajero/0000, mozo/1111
        </p>
      )}
    </form>
  );
}
