import { useEffect, useState } from "react";
import { api, apiError } from "../services/api";
import { useToast } from "../components/Toast";
import Badge from "../components/Badge";
import Button from "../components/Button";
import Modal from "../components/Modal";

interface Booking { _id: string; tickets: number; totalPrice: number; bookedAt: string; status: "confirmed" | "cancelled"; eventId: { name: string; venue: string; category: string; dateTime: string; ticketPrice: number; eventCode: string } | string; }

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tab, setTab] = useState<"upcoming" | "past" | "cancelled">("upcoming");
  const [loading, setLoading] = useState(true);
  const [toCancel, setToCancel] = useState<Booking | null>(null);
  const toast = useToast();
  const load = async () => {
    setLoading(true);
    try { const res = await api.get<Booking[]>("/api/bookings/me"); setBookings(res.data); }
    catch (e) { toast(apiError(e), "err"); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const now = Date.now();
  const eventDate = (b: Booking) => typeof b.eventId === "string" ? 0 : new Date(b.eventId.dateTime).getTime();
  const filtered = bookings.filter((b) => {
    if (tab === "cancelled") return b.status === "cancelled";
    if (b.status !== "confirmed") return false;
    return tab === "upcoming" ? eventDate(b) > now : eventDate(b) <= now;
  });
  const cancellable = (b: Booking) => b.status === "confirmed" && eventDate(b) > now;
  const confirmCancel = async () => {
    if (!toCancel) return;
    try { await api.post(`/api/bookings/${toCancel._id}/cancel`); toast("Booking cancelled — seats returned."); setToCancel(null); load(); }
    catch (e) { toast(apiError(e), "err"); }
  };
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-extrabold">My Bookings</h1>
      <div className="mt-4 flex gap-2" role="tablist">
        {(["upcoming", "past", "cancelled"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize ${tab === t ? "bg-brand-600 text-white" : "bg-white dark:bg-slate-900 border"}`}>{t}</button>
        ))}
      </div>
      {loading && <p className="mt-6 text-slate-500">Loading your bookings…</p>}
      {!loading && filtered.length === 0 && <p className="mt-6 rounded-card bg-white p-8 text-center text-slate-500 shadow-soft dark:bg-slate-900">No {tab} bookings yet.</p>}
      <div className="mt-6 space-y-4">
        {filtered.map((b) => (
          <div key={b._id} className="rounded-card bg-white p-5 shadow-soft dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">{typeof b.eventId === "string" ? "Event" : b.eventId.name}</h2>
              <Badge tone={b.status === "cancelled" ? "red" : "green"}>{b.status}</Badge>
            </div>
            <p className="mt-1 text-sm text-slate-500">{typeof b.eventId !== "string" && `${new Date(b.eventId.dateTime).toLocaleString()} · ${b.eventId.venue}`}</p>
            <p className="mt-1 text-sm">{b.tickets} ticket(s) · Total Rs. {b.totalPrice} · Booked {new Date(b.bookedAt).toLocaleString()}</p>
            {cancellable(b) && <Button className="mt-3 bg-red-600 hover:bg-red-700" onClick={() => setToCancel(b)}>Cancel booking</Button>}
          </div>
        ))}
      </div>
      {toCancel && (
        <Modal title="Cancel this booking?" onClose={() => setToCancel(null)}>
          <p className="text-sm">Your {toCancel.tickets} ticket(s) will be returned to the event. This cannot be undone.</p>
          <div className="mt-4 flex gap-2"><Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={confirmCancel}>Yes, cancel</Button><Button className="flex-1 bg-slate-200 text-slate-800 hover:bg-slate-300" onClick={() => setToCancel(null)}>Keep booking</Button></div>
        </Modal>
      )}
    </div>
  );
}
