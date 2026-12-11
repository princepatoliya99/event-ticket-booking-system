import { EventRepository } from "../repositories/event.repository";
import { BookingRepository } from "../repositories/booking.repository";
import { Event } from "../models/Event";
import { ApiError } from "../utils/errors";

export class BookingService {
  constructor(
    private events: EventRepository = new EventRepository(),
    private bookings: BookingRepository = new BookingRepository()
  ) {}
  async book(userId: string, eventId: string, tickets: number) {
    const now = new Date();
    const event = await this.events.findById(eventId);
    if (!event) throw new ApiError(404, "EVENT_NOT_FOUND", "Event not found.");
    if (event.dateTime.getTime() <= now.getTime())
      throw new ApiError(400, "EVENT_STARTED", "This event has already started and cannot be booked.");
    // Atomic decrement: only succeeds if seatsAvailable >= tickets at that instant.
    const updated = await this.events.decrementSeats(eventId, tickets, now);
    if (!updated) throw new ApiError(400, "NOT_ENOUGH_SEATS", "Not enough seats available.");
    try {
      const booking = await this.bookings.create({
        userId, eventId, tickets, totalPrice: event.ticketPrice * tickets,
      });
      return await booking.populate("eventId", "name venue category dateTime ticketPrice eventCode");
    } catch (e) {
      // Roll seats back if the booking insert fails.
      await Event.findByIdAndUpdate(eventId, { $inc: { seatsAvailable: tickets } });
      throw e;
    }
  }
  async myBookings(userId: string) {
    return this.bookings.findByUser(userId);
  }
  async cancel(userId: string, bookingId: string) {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new ApiError(404, "BOOKING_NOT_FOUND", "Booking not found.");
    if (String(booking.userId) !== String(userId))
      throw new ApiError(403, "FORBIDDEN", "You can only cancel your own bookings.");
    if (booking.status === "cancelled")
      throw new ApiError(400, "ALREADY_CANCELLED", "This booking has already been cancelled.");
    const event = await this.events.findById(String(booking.eventId));
    if (!event) throw new ApiError(404, "EVENT_NOT_FOUND", "Event not found.");
    if (event.dateTime.getTime() <= Date.now())
      throw new ApiError(400, "EVENT_STARTED", "This event has already started and cannot be cancelled.");
    const cancelled = await this.bookings.cancel(bookingId, userId);
    if (!cancelled) throw new ApiError(400, "ALREADY_CANCELLED", "This booking has already been cancelled.");
    await this.events.incrementSeats(String(booking.eventId), booking.tickets);
    return cancelled;
  }
}
