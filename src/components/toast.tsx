"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

type ToastKind = "success" | "error" | "info";
interface Toast {
  id: number;
  kind: ToastKind;
  msg: string;
}

const ToastCtx = createContext<(kind: ToastKind, msg: string) => void>(() => {});

export function useToast() {
  return useContext(ToastCtx);
}

const KIND_META: Record<ToastKind, { icon: typeof CheckCircle2; ring: string }> = {
  success: { icon: CheckCircle2, ring: "text-[var(--color-brand-600)]" },
  error: { icon: AlertCircle, ring: "text-red-500" },
  info: { icon: Info, ring: "text-[var(--color-ink-muted)]" },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const push = useCallback((kind: ToastKind, msg: string) => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, kind, msg }]);
    setTimeout(() => dismiss(id), 4000);
  }, [dismiss]);

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
        {toasts.map((t) => {
          const { icon: Icon, ring } = KIND_META[t.kind];
          return (
            <div
              key={t.id}
              role="status"
              className="toast pointer-events-auto flex items-start gap-2.5 rounded-lg border border-[var(--color-line)] bg-white px-4 py-3 text-sm text-[var(--color-ink)] shadow-lg"
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${ring}`} aria-hidden />
              <span className="flex-1">{t.msg}</span>
              <button
                aria-label="Dismiss"
                title="Dismiss"
                onClick={() => dismiss(t.id)}
                className="-mr-1 shrink-0 rounded p-0.5 text-[var(--color-ink-muted)] transition hover:text-[var(--color-ink)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}
