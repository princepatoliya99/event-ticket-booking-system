import { EventRepository } from "../repositories/event.repository";
import { Event } from "../models/Event";
import { ApiError } from "../utils/errors";

function isDup(e: unknown) {
  return e && typeof e === "object" && (e as { code?: number }).code === 11000;
}
export interface EventInput { eventCode: string; name: string; venue: string; category: string; dateTime: string; ticketPrice: number; seatsAvailable: number; }

export class EventService {
  constructor(private events: EventRepository = new EventRepository()) {}
  async create(data: EventInput) {
    try { return await this.events.create(data as never); }
    catch (e) { if (isDup(e)) throw new ApiError(409, "EVENT_CODE_EXISTS", "An event with this event code already exists."); throw e; }
  }
  async listUpcoming(page = 1, limit = 12, sort = "dateTime") {
    const now = new Date();
    const sortMap: Record<string, Record<string, 1 | -1>> = {
      dateTime: { dateTime: 1 }, "-dateTime": { dateTime: -1 },
      ticketPrice: { ticketPrice: 1 }, "-ticketPrice": { ticketPrice: -1 },
    };
    const sortObj = sortMap[sort] || { dateTime: 1 };
    const total = await Event.countDocuments({ dateTime: { $gt: now } });
    const items = await Event.find({ dateTime: { $gt: now } }).sort(sortObj).skip((page - 1) * limit).limit(limit);
    return { events: items, page, limit, total, totalPages: Math.ceil(total / limit) || 1 };
  }
  async search(q: { name?: string; venue?: string; category?: string; from?: string; to?: string; minPrice?: string; maxPrice?: string }, page = 1, limit = 12) {
    const filter: Record<string, unknown> = { dateTime: { $gt: new Date() } };
    if (q.name) filter.name = { $regex: q.name, $options: "i" };
    if (q.venue) filter.venue = { $regex: q.venue, $options: "i" };
    if (q.category) filter.category = q.category;
    if (q.from || q.to) {
      const range: Record<string, Date> = {};
      if (q.from) range.$gte = new Date(q.from);
      if (q.to) range.$lte = new Date(q.to);
      // date range narrows the upcoming filter; keep the later of now / from
      filter.dateTime = { $gt: new Date(), ...range };
      if (q.from) (filter.dateTime as Record<string, Date>).$gte = new Date(Math.max(new Date(q.from).getTime(), Date.now()));
    }
    if (q.minPrice !== undefined || q.maxPrice !== undefined) {
      const pr: Record<string, number> = {};
      if (q.minPrice !== undefined) pr.$gte = Number(q.minPrice);
      if (q.maxPrice !== undefined) pr.$lte = Number(q.maxPrice);
      filter.ticketPrice = pr;
    }
    const total = await Event.countDocuments(filter);
    const items = await Event.find(filter).sort({ dateTime: 1 }).skip((page - 1) * limit).limit(limit);
    return { events: items, page, limit, total, totalPages: Math.ceil(total / limit) || 1 };
  }
  async update(id: string, data: Partial<EventInput>) {
    const existing = await this.events.findById(id);
    if (!existing) throw new ApiError(404, "EVENT_NOT_FOUND", "Event not found.");
    if (data.eventCode && data.eventCode !== existing.eventCode) {
      const clash = await this.events.findByCode(data.eventCode);
      if (clash) throw new ApiError(409, "EVENT_CODE_EXISTS", "An event with this event code already exists.");
    }
    try { return await this.events.update(id, data as never); }
    catch (e) { if (isDup(e)) throw new ApiError(409, "EVENT_CODE_EXISTS", "An event with this event code already exists."); throw e; }
  }
  async remove(id: string) {
    const existing = await this.events.findById(id);
    if (!existing) throw new ApiError(404, "EVENT_NOT_FOUND", "Event not found.");
    await this.events.delete(id);
    return { message: "Event deleted." };
  }
  async addSeats(id: string, seats: number) {
    const existing = await this.events.findById(id);
    if (!existing) throw new ApiError(404, "EVENT_NOT_FOUND", "Event not found.");
    return this.events.incrementSeats(id, seats);
  }
}
