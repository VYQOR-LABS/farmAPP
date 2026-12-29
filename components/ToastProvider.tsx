'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';

type ToastKind = 'success' | 'error' | 'info';
type Toast = { id: number; kind: ToastKind; message: string };

const ToastContext = createContext<(message: string, kind?: ToastKind) => void>(() => undefined);

export function useToast() {
  return useContext(ToastContext);
}

export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, kind: ToastKind = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, kind, message }]);
    window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), 4000);
  }, []);

  useEffect(() => {
    function onToast(event: Event) {
      const detail = (event as CustomEvent<{ message: string; kind?: ToastKind }>).detail;
      toast(detail.message, detail.kind);
    }
    window.addEventListener('payassure-toast', onToast);
    return () => window.removeEventListener('payassure-toast', onToast);
  }, [toast]);

  return <ToastContext.Provider value={toast}><>{children}</><div className="fixed right-4 top-4 z-[100] flex w-[calc(100%-32px)] max-w-sm flex-col gap-3" aria-live="polite">{toasts.map((item) => {const Icon=item.kind==='success'?CheckCircle2:item.kind==='error'?CircleAlert:Info;const styles=item.kind==='success'?'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]':item.kind==='error'?'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]':'border-[#FDBA74] bg-[#FFF8F1] text-[#431407]';return <div key={item.id} role="status" className={`flex min-h-10 items-start gap-3 rounded-[14px] border px-4 py-3 shadow-lg ${styles}`}><Icon size={20} className="mt-0.5 shrink-0"/><p className="flex-1 text-sm font-semibold leading-5">{item.message}</p><button type="button" aria-label="Dismiss notification" onClick={()=>setToasts((current)=>current.filter((toastItem)=>toastItem.id!==item.id))} className="grid h-7 w-7 shrink-0 place-items-center rounded-lg opacity-70"><X size={16}/></button></div>})}</div></ToastContext.Provider>;
}
