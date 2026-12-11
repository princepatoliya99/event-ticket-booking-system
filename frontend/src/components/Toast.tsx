import { createContext, useContext, useState, ReactNode, useCallback } from "react";
const Ctx = createContext<(msg: string, kind?: "ok" | "err") => void>(() => {});
export const useToast = () => useContext(Ctx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ msg: string; kind: string } | null>(null);
  const show = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    setToast({ msg, kind }); setTimeout(() => setToast(null), 4000);
  }, []);
  return (
    <Ctx.Provider value={show}>{children}
      {toast && <div className={`fixed bottom-4 left-1/2 z-[60] -translate-x-1/2 rounded-full px-5 py-3 text-sm text-white shadow-lg ${toast.kind === "err" ? "bg-red-600" : "bg-slate-900"}`} role="status">{toast.msg}</div>}
    </Ctx.Provider>
  );
}
