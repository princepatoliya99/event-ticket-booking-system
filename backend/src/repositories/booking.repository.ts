import { Booking } from "../models/Booking";
export class BookingRepository {
  create(data: { userId: string; eventId: string; tickets: number; totalPrice: number }) {
    return Booking.create({ ...data, bookedAt: new Date(), status: "confirmed" });
  }
  findById(id: string) { return Booking.findById(id); }
  findByUser(userId: string) {
    return Booking.find({ userId }).populate("eventId", "name venue category dateTime ticketPrice eventCode").sort({ bookedAt: -1 });
  }
  // Atomic status switch: only confirmed -> cancelled succeeds, so double-cancel is impossible.
  cancel(id: string, userId: string) {
    return Booking.findOneAndUpdate({ _id: id, userId, status: "confirmed" }, { status: "cancelled" }, { new: true });
  }
}
