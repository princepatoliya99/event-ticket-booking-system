import { z } from "zod";
export const eventSchema = z.object({
  eventCode: z.string().trim().min(1),
  name: z.string().trim().min(1),
  venue: z.string().trim().min(1),
  category: z.enum(["concert", "conference", "sports", "theatre"]),
  dateTime: z.string().datetime({ message: "dateTime must be a valid ISO 8601 date." }),
  ticketPrice: z.number().min(0),
  seatsAvailable: z.number().int().min(0),
});
export const eventUpdateSchema = eventSchema.partial();
export const ticketsSchema = z.object({ tickets: z.number({ invalid_type_error: "tickets must be a number." }).int("tickets must be a whole number.").min(1, "tickets must be at least 1.") });
export const seatsSchema = z.object({ seats: z.number({ invalid_type_error: "seats must be a number." }).int("seats must be a whole number.").min(1, "seats must be at least 1.") });
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
