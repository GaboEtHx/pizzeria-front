import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useBloquearScroll } from '../utils/pantalla';

/** Ventana centrada en PC y tablet; en celular sube desde abajo, al alcance del pulgar. */
export function Modal({
  open,
  onClose,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const cerrar = useRef(onClose);
  cerrar.current = onClose;
  useBloquearScroll(open);

  useEffect(() => {
    if (!open) return;
    const anterior = document.activeElement as HTMLElement | null;
    caja.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && cerrar.current();
    window.addEventListener('keydown', tecla);
    return () => {
      window.removeEventListener('keydown', tecla);
      anterior?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  // Va directo en <body>: abierta desde la cabecera, la barra inferior la taparía
  return createPortal(
    <div
      className="fixed inset-0 bg-[#0a1838]/60 dark:bg-black/70 fondo-ventana z-[60] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={caja}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        className={`hoja bg-elevado shadow-2xl w-full rounded-t-3xl sm:rounded-3xl outline-none ${
          wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'
        } p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-h-[92dvh] overflow-y-auto overscroll-contain`}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-slate-500 py-8 justify-center" role="status">
      <svg className="animate-spin h-5 w-5 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      {label && <span className="text-sm">{label}</span>}
    </div>
  );
}
