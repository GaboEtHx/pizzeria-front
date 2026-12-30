import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { CircleHelp, TriangleAlert } from 'lucide-react';
import { Boton } from './ui';

interface Opciones {
  /** Texto del botón que acepta */
  si?: string;
  peligro?: boolean;
}

const Ctx = createContext<(pregunta: string, o?: Opciones) => Promise<boolean>>(async () => false);

/** Reemplaza al confirm() del navegador: `if (!(await confirmar('¿Seguro?'))) return;` */
export const useConfirmar = () => useContext(Ctx);

export function ConfirmarProvider({ children }: { children: ReactNode }) {
  const [abierta, setAbierta] = useState<{ pregunta: string; o: Opciones } | null>(null);
  const resolver = useRef<(si: boolean) => void>();
  const boton = useRef<HTMLButtonElement>(null);

  const confirmar = useCallback((pregunta: string, o: Opciones = {}) => {
    resolver.current?.(false); // solo puede haber una pregunta a la vez
    setAbierta({ pregunta, o });
    return new Promise<boolean>((r) => {
      resolver.current = r;
    });
  }, []);
  const responder = (si: boolean) => {
    resolver.current?.(si);
    resolver.current = undefined;
    setAbierta(null);
  };
  const cerrar = useRef(responder);
  cerrar.current = responder;

  useEffect(() => {
    if (!abierta) return;
    const anterior = document.activeElement as HTMLElement | null;
    boton.current?.focus();
    // En captura: Escape cierra la pregunta y no la ventana que está detrás
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      cerrar.current(false);
    };
    window.addEventListener('keydown', tecla, true);
    return () => {
      window.removeEventListener('keydown', tecla, true);
      anterior?.focus?.({ preventScroll: true });
    };
  }, [abierta]);

  const fin = abierta ? abierta.pregunta.indexOf('?') + 1 : 0;
  const Icono = abierta?.o.peligro ? TriangleAlert : CircleHelp;
  return (
    <Ctx.Provider value={confirmar}>
      {children}
      {abierta && (
        <div
          className="fondo-ventana fixed inset-0 z-[70] bg-[#0a1838]/60 dark:bg-black/70 flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && responder(false)}
        >
          <div role="alertdialog" aria-modal="true" aria-labelledby="confirmar-titulo" className="hoja bg-elevado rounded-3xl shadow-2xl w-full max-w-sm p-6 text-center">
            <span className={`salta w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${abierta.o.peligro ? 'bg-red-50 text-red-600' : 'bg-sol text-sobre-sol'}`}>
              <Icono size={30} />
            </span>
            <h3 id="confirmar-titulo" className="text-lg font-extrabold text-slate-900 leading-snug [overflow-wrap:anywhere]">{abierta.pregunta.slice(0, fin) || abierta.pregunta}</h3>
            {fin > 0 && <p className="text-sm text-slate-600 mt-2">{abierta.pregunta.slice(fin).trim()}</p>}
            <div className="grid grid-cols-2 gap-2 mt-6">
              <Boton variante="secundario" onClick={() => responder(false)} className="min-h-12">
                Volver
              </Boton>
              <Boton ref={boton} variante={abierta.o.peligro ? 'alerta' : 'primario'} onClick={() => responder(true)} className="min-h-12">
                {abierta.o.si || 'Sí, continuar'}
              </Boton>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
