import mongoose, { Schema, Document, Types } from "mongoose";
export interface IBooking extends Document {
  userId: Types.ObjectId; eventId: Types.ObjectId; tickets: number;
  totalPrice: number; bookedAt: Date; status: "confirmed" | "cancelled";
}
const bookingSchema = new Schema<IBooking>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    tickets: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: "tickets must be an integer" } },
    totalPrice: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, default: () => new Date() },
    status: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed" },
  },
  { timestamps: true }
);
bookingSchema.index({ userId: 1 });
bookingSchema.index({ eventId: 1 });
export const Booking = mongoose.model<IBooking>("Booking", bookingSchema);
