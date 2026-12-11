import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import EventCard from "../components/EventCard";
import BookModal from "../components/BookModal";
import { useDebounce } from "../hooks/useDebounce";
import { api, apiError } from "../services/api";
import { useToast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";
import type { EventItem } from "../types/event";

interface ListResp { events: EventItem[]; total: number; page: number; totalPages: number; }

export default function HomePage() {
  const [params, setParams] = useSearchParams();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<EventItem | null>(null);
  const toast = useToast();
  const { user } = useAuth();

  const q = params.get("q") || "";
  const category = params.get("category") || "";
  const from = params.get("from") || "";
  const to = params.get("to") || "";
  const maxPrice = params.get("maxPrice") || "";
  const sort = params.get("sort") || "dateTime";
  const debouncedQ = useDebounce(q, 400);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };
  const clearFilters = () => setParams({}, { replace: true });

  const load = useCallback(async () => {
    if (!user) { setLoading(false); setEvents([]); return; }
    setLoading(true); setError("");
    try {
      const hasFilter = debouncedQ || category || from || to || maxPrice;
      const url = hasFilter ? "/api/events/search" : "/api/events";
      const res = await api.get<ListResp>(url, { params: { name: debouncedQ || undefined, category: category || undefined, from: from || undefined, to: to || undefined, maxPrice: maxPrice || undefined, sort } });
      setEvents(res.data.events || []);
    } catch (e) { const m = apiError(e); setError(m); toast(m, "err"); }
    finally { setLoading(false); }
  }, [user, debouncedQ, category, from, to, maxPrice, sort]);

  useEffect(() => { load(); }, [load]);
  const sorted = useMemo(() => {
    const list = [...events];
    if (sort === "ticketPrice") list.sort((a, b) => a.ticketPrice - b.ticketPrice);
    if (sort === "-ticketPrice") list.sort((a, b) => b.ticketPrice - a.ticketPrice);
    return list;
  }, [events, sort]);

  return (
    <div>
      <section className="mx-auto max-w-7xl px-4 py-12 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">Find your next <span className="text-brand-600">unforgettable night</span>.</h1>
        <p className="mx-auto mt-3 max-w-xl text-slate-500">Concerts, conferences, sports and theatre — book tickets in seconds.</p>
        <div className="mx-auto mt-6 flex max-w-xl gap-2">
          <input value={q} onChange={(e) => setParam("q", e.target.value)} placeholder="Search events, venues, categories…" aria-label="Search events" className="w-full rounded-full border border-slate-300 bg-white px-5 py-3 text-sm outline-none focus:border-brand-600 dark:border-slate-700 dark:bg-slate-900" />
          <button className="shrink-0 rounded-full bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700" onClick={load}>Search</button>
        </div>
        <div className="mx-auto mt-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Filter by category">
          {["", "concert", "conference", "sports", "theatre"].map((c) => (
            <button key={c || "all"} onClick={() => setParam("category", c)} className={`rounded-full px-4 py-1.5 text-sm font-medium ${category === c ? "bg-brand-600 text-white" : "bg-white dark:bg-slate-900 border"}`}>{c || "All"}</button>
          ))}
        </div>
        <div className="mx-auto mt-4 flex flex-wrap items-center justify-center gap-3 text-sm">
          <label>From <input type="date" value={from} onChange={(e) => setParam("from", e.target.value)} className="rounded-lg border px-2 py-1 dark:bg-slate-900" /></label>
          <label>To <input type="date" value={to} onChange={(e) => setParam("to", e.target.value)} className="rounded-lg border px-2 py-1 dark:bg-slate-900" /></label>
          <label>Max price <input type="range" min="0" max="2000" step="50" value={maxPrice || 2000} onChange={(e) => setParam("maxPrice", e.target.value)} aria-label="Maximum price" /> Rs. {maxPrice || "2000+"}</label>
          <label>Sort <select value={sort} onChange={(e) => setParam("sort", e.target.value)} className="rounded-lg border px-2 py-1 dark:bg-slate-900"><option value="dateTime">Date</option><option value="ticketPrice">Price: low to high</option><option value="-ticketPrice">Price: high to low</option></select></label>
          <button onClick={clearFilters} className="text-brand-600 underline">Clear filters</button>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-16">
        {!user && <p className="rounded-card bg-white p-8 text-center shadow-soft dark:bg-slate-900">Please <Link to="/login" className="text-brand-600 underline">log in</Link> or <Link to="/register" className="text-brand-600 underline">register</Link> to browse events.</p>}
        {user && loading && <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading events">{[1,2,3].map((i) => <div key={i} className="h-64 animate-pulse rounded-card bg-slate-200 dark:bg-slate-800" />)}</div>}
        {user && !loading && error && <p className="rounded-card bg-white p-8 text-center text-red-600 shadow-soft dark:bg-slate-900">{error}</p>}
        {user && !loading && !error && sorted.length === 0 && <p className="rounded-card bg-white p-8 text-center text-slate-500 shadow-soft dark:bg-slate-900">No events found. Try clearing the filters.</p>}
        {user && !loading && sorted.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((e) => <EventCard key={e.id} event={e} onBook={setSelected} />)}
          </div>
        )}
      </section>
      {selected && <BookModal event={selected} onClose={() => setSelected(null)} onBooked={load} />}
    </div>
  );
}
