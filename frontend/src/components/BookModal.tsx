import { useState } from "react";
import Modal from "./Modal";
import Button from "./Button";
import { api, apiError } from "../services/api";
import { useToast } from "./Toast";
import type { EventItem } from "../types/event";

export default function BookModal({ event, onClose, onBooked }: { event: EventItem; onClose: () => void; onBooked: () => void }) {
  const [tickets, setTickets] = useState(1);
  const [done, setDone] = useState<{ totalPrice: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const confirm = async () => {
    setLoading(true);
    try {
      const res = await api.post(`/api/events/${event.id}/book`, { tickets });
      setDone({ totalPrice: res.data.totalPrice });
      onBooked();
    } catch (e) { toast(apiError(e), "err"); } finally { setLoading(false); }
  };
  if (done) return (
    <Modal title="Booking confirmed!" onClose={onClose}>
      <p className="text-4xl text-center">🎉</p>
      <p className="mt-2 text-center text-sm">Your booking for <b>{event.name}</b> is confirmed.</p>
      <p className="mt-1 text-center text-sm text-slate-500">{tickets} ticket(s) · Total Rs. {done.totalPrice}</p>
      <Button className="mt-4 w-full" onClick={onClose}>Done</Button>
    </Modal>
  );
  return (
    <Modal title={`Book — ${event.name}`} onClose={onClose}>
      <p className="text-sm text-slate-500">{event.venue} · Rs. {event.ticketPrice} per ticket · {event.seatsAvailable} seats left</p>
      <div className="mt-4 flex items-center justify-center gap-4">
        <button aria-label="Decrease tickets" disabled={tickets <= 1} onClick={() => setTickets((t) => Math.max(1, t - 1))} className="h-10 w-10 rounded-full border text-lg disabled:opacity-40">−</button>
        <span className="text-2xl font-bold" aria-label="Ticket quantity">{tickets}</span>
        <button aria-label="Increase tickets" disabled={tickets >= event.seatsAvailable} onClick={() => setTickets((t) => Math.min(event.seatsAvailable, t + 1))} className="h-10 w-10 rounded-full border text-lg disabled:opacity-40">+</button>
      </div>
      <p className="mt-3 text-center text-lg font-bold">Total: Rs. {tickets * event.ticketPrice}</p>
      <Button className="mt-4 w-full" disabled={loading} onClick={confirm}>{loading ? "Booking…" : "Confirm booking"}</Button>
    </Modal>
  );
}
