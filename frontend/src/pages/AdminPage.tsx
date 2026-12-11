import { useEffect, useMemo, useState } from "react";
import { api, apiError } from "../services/api";
import { useToast } from "../components/Toast";
import Button from "../components/Button";
import Input from "../components/Input";
import Modal from "../components/Modal";
import Badge from "../components/Badge";
import type { EventItem } from "../types/event";

interface FormState { eventCode: string; name: string; venue: string; category: string; dateTime: string; ticketPrice: string; seatsAvailable: string; }
const EMPTY: FormState = { eventCode: "", name: "", venue: "", category: "concert", dateTime: "", ticketPrice: "", seatsAvailable: "" };

export default function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [formError, setFormError] = useState("");
  const [toDelete, setToDelete] = useState<EventItem | null>(null);
  const [seatsFor, setSeatsFor] = useState<EventItem | null>(null);
  const [seats, setSeats] = useState("");
  const toast = useToast();
  const load = async () => {
    setLoading(true);
    try { const res = await api.get<{ events: EventItem[] }>("/api/events", { params: { limit: 50 } }); setEvents(res.data.events || []); }
    catch (e) { toast(apiError(e), "err"); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const stats = useMemo(() => ({
    total: events.length,
    seats: events.reduce((s, e) => s + e.seatsAvailable, 0),
    soldOut: events.filter((e) => e.seatsAvailable <= 0).length,
    upcoming: events.filter((e) => new Date(e.dateTime).getTime() > Date.now()).length,
  }), [events]);
  const openAdd = () => { setEditing(null); setForm(EMPTY); setFormError(""); setFormOpen(true); };
  const openEdit = (e: EventItem) => {
    setEditing(e);
    setForm({ eventCode: e.eventCode, name: e.name, venue: e.venue, category: e.category, dateTime: e.dateTime.slice(0, 16), ticketPrice: String(e.ticketPrice), seatsAvailable: String(e.seatsAvailable) });
    setFormError(""); setFormOpen(true);
  };
  const save = async () => {
    if (!form.eventCode.trim() || !form.name.trim() || !form.venue.trim() || !form.dateTime) { setFormError("Event code, name, venue and date/time are required."); return; }
    const body = { eventCode: form.eventCode.trim(), name: form.name.trim(), venue: form.venue.trim(), category: form.category, dateTime: new Date(form.dateTime).toISOString(), ticketPrice: Number(form.ticketPrice), seatsAvailable: Number(form.seatsAvailable) };
    try {
      if (editing) await api.put(`/api/events/${editing.id}`, body);
      else await api.post("/api/events", body);
      toast(editing ? "Event updated." : "Event created."); setFormOpen(false); load();
    } catch (e) { setFormError(apiError(e)); }
  };
  const doDelete = async () => {
    if (!toDelete) return;
    try { await api.delete(`/api/events/${toDelete.id}`); toast("Event deleted."); setToDelete(null); load(); }
    catch (e) { toast(apiError(e), "err"); }
  };
  const doAddSeats = async () => {
    if (!seatsFor || Number(seats) < 1) return;
    try { await api.post(`/api/events/${seatsFor.id}/add-seats`, { seats: Number(seats) }); toast("Seats added."); setSeatsFor(null); setSeats(""); load(); }
    catch (e) { toast(apiError(e), "err"); }
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-extrabold">Admin Dashboard</h1><Button onClick={openAdd}>+ Add event</Button></div>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[["Total events", stats.total], ["Seats available", stats.seats], ["Upcoming", stats.upcoming], ["Sold out", stats.soldOut]].map(([label, v]) => (
          <div key={label} className="rounded-card bg-white p-5 shadow-soft dark:bg-slate-900"><p className="text-sm text-slate-500">{label}</p><p className="mt-1 text-2xl font-extrabold">{v}</p></div>
        ))}
      </div>
      {loading ? <p className="mt-6 text-slate-500">Loading events…</p> : (
        <div className="mt-6 overflow-x-auto rounded-card bg-white shadow-soft dark:bg-slate-900">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead><tr className="border-b text-slate-500"><th className="px-4 py-3">Event</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Seats</th><th className="px-4 py-3">Actions</th></tr></thead>
            <tbody>{events.map((e) => (
              <tr key={e.id} className="border-b last:border-0">
                <td className="px-4 py-3 font-medium">{e.name}<span className="block text-xs text-slate-400">{e.eventCode} · {e.venue}</span></td>
                <td className="px-4 py-3"><Badge>{e.category}</Badge></td>
                <td className="px-4 py-3">{new Date(e.dateTime).toLocaleString()}</td>
                <td className="px-4 py-3">Rs. {e.ticketPrice}</td>
                <td className="px-4 py-3">{e.seatsAvailable}</td>
                <td className="px-4 py-3"><div className="flex flex-wrap gap-2">
                  <button onClick={() => openEdit(e)} className="text-brand-600 underline">Edit</button>
                  <button onClick={() => { setSeatsFor(e); setSeats(""); }} className="text-brand-600 underline">Add seats</button>
                  <button onClick={() => setToDelete(e)} className="text-red-600 underline">Delete</button>
                </div></td>
              </tr>
            ))}</tbody>
          </table>
          {events.length === 0 && <p className="p-8 text-center text-slate-500">No events yet — add your first event.</p>}
        </div>
      )}
      {formOpen && (
        <Modal title={editing ? "Edit event" : "Add event"} onClose={() => setFormOpen(false)}>
          <div className="space-y-3">
            {formError && <p className="rounded-lg bg-red-100 p-2 text-sm text-red-700">{formError}</p>}
            <Input placeholder="Event code (e.g. EVT-001)" value={form.eventCode} onChange={(e) => setForm({ ...form, eventCode: e.target.value })} />
            <Input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input placeholder="Venue" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-xl border px-4 py-2.5 text-sm dark:bg-slate-900" aria-label="Category">
              {["concert", "conference", "sports", "theatre"].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <Input type="datetime-local" value={form.dateTime} onChange={(e) => setForm({ ...form, dateTime: e.target.value })} aria-label="Date and time" />
            <Input type="number" min="0" placeholder="Ticket price" value={form.ticketPrice} onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })} />
            <Input type="number" min="0" placeholder="Seats available" value={form.seatsAvailable} onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })} />
            <Button className="w-full" onClick={save}>{editing ? "Save changes" : "Create event"}</Button>
          </div>
        </Modal>
      )}
      {toDelete && (
        <Modal title="Delete this event?" onClose={() => setToDelete(null)}>
          <p className="text-sm">“{toDelete.name}” will be permanently deleted.</p>
          <div className="mt-4 flex gap-2"><Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={doDelete}>Yes, delete</Button><Button className="flex-1 bg-slate-200 text-slate-800 hover:bg-slate-300" onClick={() => setToDelete(null)}>Cancel</Button></div>
        </Modal>
      )}
      {seatsFor && (
        <Modal title={`Add seats — ${seatsFor.name}`} onClose={() => setSeatsFor(null)}>
          <Input type="number" min="1" placeholder="Number of seats" value={seats} onChange={(e) => setSeats(e.target.value)} />
          <Button className="mt-3 w-full" onClick={doAddSeats}>Add seats</Button>
        </Modal>
      )}
    </div>
  );
}
