import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { AuthController } from "../controllers/auth.controller";
import { validateBody } from "../middleware/validate";
import { loginSchema } from "../utils/validation";
const router = Router();
const controller = new AuthController();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.string().email("Enter a valid email."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});
router.post("/register", authLimiter, validateBody(registerSchema), controller.register);
router.post("/login", authLimiter, validateBody(loginSchema), controller.login);
export default router;
