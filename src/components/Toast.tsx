import { Check, TriangleAlert } from 'lucide-react';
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
            className={`entra pl-2.5 pr-5 py-2.5 rounded-2xl shadow-xl max-w-md text-white text-[15px] font-bold flex items-center gap-3 ${
              t.type === 'err' ? 'sacude bg-red-600' : 'bg-albahaca'
            }`}
          >
            <span className="salta w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              {t.type === 'err' ? <TriangleAlert size={18} /> : <Check size={20} strokeWidth={3} />}
            </span>
            {t.text.replace(/^✅ /, '')}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
