import type { EventItem } from "../types/event";

const categoryLabel: Record<EventItem["category"], string> = {
  concert: "Concert",
  conference: "Conference",
  sports: "Sports",
  theatre: "Theatre",
};

// FIXED map (was dynamic `bg-category-${event.category}`, which Tailwind cannot see at build time)
const categoryClass: Record<EventItem["category"], string> = {
  concert: "bg-pink-600",
  conference: "bg-blue-600",
  sports: "bg-emerald-600",
  theatre: "bg-amber-600",
};

export function getEventState(event: EventItem, totalSeats = 100) {
  const started = new Date(event.dateTime).getTime() <= Date.now();
  const soldOut = event.seatsAvailable <= 0;
  const fewLeft = !soldOut && event.seatsAvailable <= 5;
  return { started, soldOut, fewLeft, percentLeft: Math.max(0, Math.min(100, (event.seatsAvailable / totalSeats) * 100)) };
}

export default function EventCard({ event, onBook }: { event: EventItem; onBook: (e: EventItem) => void }) {
  const { started, soldOut, fewLeft, percentLeft } = getEventState(event);
  const disabled = started || soldOut;
  const reason = started ? "This event has already started." : soldOut ? "This event is sold out." : undefined;
  return (
    <article className="group overflow-hidden rounded-card bg-white shadow-soft transition hover:-translate-y-1 hover:shadow-lg dark:bg-slate-900">
      <div className="p-5">
        <div className="flex items-start justify-between gap-2">
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold text-white ${categoryClass[event.category]}`}>
            {categoryLabel[event.category]}
          </span>
          {fewLeft && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">Few seats left</span>}
          {soldOut && <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800">Sold Out</span>}
          {started && <span className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700">Started</span>}
        </div>
        <h3 className="mt-3 text-lg font-bold leading-snug">{event.name}</h3>
        <p className="mt-1 text-sm text-slate-500">
          {new Date(event.dateTime).toLocaleString()} · {event.venue}
        </p>
        <div className="mt-4">
          <div className="flex justify-between text-xs text-slate-500">
            <span>{event.seatsAvailable} seats left</span>
            <span>Rs. {event.ticketPrice}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" role="progressbar" aria-valuenow={event.seatsAvailable} aria-label="Seats left">
            <div className="h-full bg-brand-500 transition-all" style={{ width: `${percentLeft}%` }} />
          </div>
        </div>
        <button
          onClick={() => onBook(event)}
          disabled={disabled}
          title={reason}
          aria-label={disabled ? `Book ${event.name}, unavailable: ${reason}` : `Book ${event.name}`}
          className="mt-4 w-full rounded-full bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700"
        >
          {started ? "Started" : soldOut ? "Sold Out" : "Book tickets"}
        </button>
      </div>
    </article>
  );
}
