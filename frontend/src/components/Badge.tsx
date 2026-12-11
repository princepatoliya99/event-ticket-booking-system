export default function Badge({ children, tone = "slate" }: { children: React.ReactNode; tone?: "green" | "red" | "amber" | "slate" | "blue" }) {
  const map = { green: "bg-emerald-100 text-emerald-800", red: "bg-red-100 text-red-800", amber: "bg-amber-100 text-amber-800", slate: "bg-slate-200 text-slate-700", blue: "bg-blue-100 text-blue-800" };
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${map[tone]}`}>{children}</span>;
}
