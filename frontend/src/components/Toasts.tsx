/**
 * Short notifications in the corner ("Saved ✓", error messages). Call `useToast()(message, kind)` anywhere.
 */
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

type Kind = '' | 'bad';
interface Toast {
  id: number;
  msg: string;
  kind: Kind;
  out: boolean;
}

const ToastContext = createContext<(msg: string, kind?: Kind) => void>(() => {});

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const show = useCallback((msg: string, kind: Kind = '') => {
    const id = nextId++;
    setToasts((t) => [...t, { id, msg, kind, out: false }]);
    // Fade out after 2.6 s (CSS transition on .out), then remove.
    setTimeout(() => setToasts((t) => t.map((x) => (x.id === id ? { ...x, out: true } : x))), 2600);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3100);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div id="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind} ${t.out ? 'out' : ''}`}>
            {t.msg}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
