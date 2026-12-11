import mongoose, { Schema, Document } from "mongoose";
export type Category = "concert" | "conference" | "sports" | "theatre";
export interface IEvent extends Document {
  eventCode: string; name: string; venue: string; category: Category;
  dateTime: Date; ticketPrice: number; seatsAvailable: number;
}
const eventSchema = new Schema<IEvent>(
  {
    eventCode: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: ["concert", "conference", "sports", "theatre"] },
    dateTime: { type: Date, required: true },
    ticketPrice: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0, validate: { validator: Number.isInteger, message: "seatsAvailable must be an integer" } },
  },
  { timestamps: true }
);
eventSchema.index({ name: "text", venue: "text" });
eventSchema.index({ category: 1 });
eventSchema.index({ dateTime: 1 });
eventSchema.index({ ticketPrice: 1 });
export const Event = mongoose.model<IEvent>("Event", eventSchema);
