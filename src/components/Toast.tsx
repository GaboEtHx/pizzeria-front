import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

interface ToastMsg {
  id: number;
  text: string;
  type: 'ok' | 'err';
}

const ToastCtx = createContext<(text: string, type?: 'ok' | 'err') => void>(() => {});

export function useToast() {
  return useContext(ToastCtx);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const toast = useCallback((text: string, type: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts([{ id, text, type }]); // solo el más reciente, para no tapar la pantalla
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="fixed z-[999] inset-x-4 top-[calc(4.5rem+env(safe-area-inset-top))] sm:top-auto sm:bottom-[calc(var(--barra)+1.5rem)] flex flex-col gap-2 items-center pointer-events-none" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-5 py-3 rounded-xl shadow-lg max-w-md text-center text-white text-sm font-semibold ${
              t.type === 'err' ? 'bg-red-600' : 'bg-green-600'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
