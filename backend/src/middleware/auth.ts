import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { ApiError } from "../utils/errors";
export interface AuthUser { id: string; role: "user" | "admin"; }
export interface AuthRequest extends Request { user?: AuthUser; }
export function authMiddleware(req: AuthRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return next(new ApiError(401, "UNAUTHORIZED", "Authentication token is required."));
  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as AuthUser;
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch {
    return next(new ApiError(401, "UNAUTHORIZED", "Invalid or expired token."));
  }
}
export function adminGuard(req: AuthRequest, _res: Response, next: NextFunction) {
  if (req.user?.role !== "admin") return next(new ApiError(403, "FORBIDDEN", "Admin access only."));
  next();
}
