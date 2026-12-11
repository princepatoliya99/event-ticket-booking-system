import { InputHTMLAttributes } from "react";
export default function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-600 dark:border-slate-700 dark:bg-slate-900 ${className}`} />;
}
