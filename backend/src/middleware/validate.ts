import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";
import { ApiError } from "../utils/errors";
export const validateBody = (schema: ZodSchema) => (req: Request, _res: Response, next: NextFunction) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return next(new ApiError(400, "VALIDATION_ERROR", parsed.error.issues[0].message));
  req.body = parsed.data;
  next();
};
