import { Router } from "express";
import { BookingController } from "../controllers/booking.controller";
import { authMiddleware } from "../middleware/auth";
const router = Router();
const c = new BookingController();
router.get("/me", authMiddleware, c.mine);
router.post("/:id/cancel", authMiddleware, c.cancel);
export default router;
