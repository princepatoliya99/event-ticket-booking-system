import { Router } from "express";
import { EventController } from "../controllers/event.controller";
import { BookingController } from "../controllers/booking.controller";
import { authMiddleware, adminGuard } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { eventSchema, eventUpdateSchema, ticketsSchema, seatsSchema } from "../utils/validation";
const router = Router();
const events = new EventController();
const bookings = new BookingController();
// Search must be registered before any :id route that could swallow it (none here, but keep order explicit).
router.get("/search", authMiddleware, events.search);
router.get("/", authMiddleware, events.list);
router.post("/", authMiddleware, adminGuard, validateBody(eventSchema), events.create);
router.put("/:id", authMiddleware, adminGuard, validateBody(eventUpdateSchema), events.update);
router.delete("/:id", authMiddleware, adminGuard, events.remove);
router.post("/:id/book", authMiddleware, validateBody(ticketsSchema), bookings.book);
router.post("/:id/add-seats", authMiddleware, adminGuard, validateBody(seatsSchema), events.addSeats);
export default router;
