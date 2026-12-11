import { ReactNode } from "react";
export default function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-md rounded-card bg-white p-6 shadow-soft dark:bg-slate-900">
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold">{title}</h2><button onClick={onClose} aria-label="Close" className="rounded-full px-3 py-1 hover:bg-slate-100 dark:hover:bg-slate-800">X</button></div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
