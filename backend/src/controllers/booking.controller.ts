import { Response, NextFunction } from "express";
import { AuthRequest } from "../middleware/auth";
import { BookingService } from "../services/booking.service";
export class BookingController {
  constructor(private svc: BookingService = new BookingService()) {}
  book = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try { res.status(201).json(await this.svc.book(req.user!.id, req.params.id, req.body.tickets)); }
    catch (e) { next(e); }
  };
  mine = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try { res.json(await this.svc.myBookings(req.user!.id)); } catch (e) { next(e); }
  };
  cancel = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try { res.json(await this.svc.cancel(req.user!.id, req.params.id)); } catch (e) { next(e); }
  };
}
