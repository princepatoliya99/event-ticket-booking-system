import { Event, IEvent } from "../models/Event";
export class EventRepository {
  findById(id: string) { return Event.findById(id); }
  findByCode(code: string) { return Event.findOne({ eventCode: code }); }
  create(data: Partial<IEvent>) { return Event.create(data); }
  update(id: string, data: Partial<IEvent>) { return Event.findByIdAndUpdate(id, data, { new: true, runValidators: true }); }
  delete(id: string) { return Event.findByIdAndDelete(id); }
  // Atomic seat decrement — the only place seats are taken. Never read-then-write.
  decrementSeats(id: string, tickets: number, now: Date) {
    return Event.findOneAndUpdate(
      { _id: id, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } },
      { $inc: { seatsAvailable: -tickets } },
      { new: true }
    );
  }
  incrementSeats(id: string, n: number) {
    return Event.findByIdAndUpdate(id, { $inc: { seatsAvailable: n } }, { new: true });
  }
}
