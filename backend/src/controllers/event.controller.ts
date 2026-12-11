import { Request, Response, NextFunction } from "express";
import { EventService } from "../services/event.service";
export class EventController {
  constructor(private svc: EventService = new EventService()) {}
  create = async (req: Request, res: Response, next: NextFunction) => {
    try { res.status(201).json(await this.svc.create(req.body)); } catch (e) { next(e); }
  };
  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
      res.json(await this.svc.listUpcoming(page, limit, String(req.query.sort || "dateTime")));
    } catch (e) { next(e); }
  };
  search = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
      res.json(await this.svc.search(req.query as never, page, limit));
    } catch (e) { next(e); }
  };
  update = async (req: Request, res: Response, next: NextFunction) => {
    try { res.json(await this.svc.update(req.params.id, req.body)); } catch (e) { next(e); }
  };
  remove = async (req: Request, res: Response, next: NextFunction) => {
    try { res.json(await this.svc.remove(req.params.id)); } catch (e) { next(e); }
  };
  addSeats = async (req: Request, res: Response, next: NextFunction) => {
    try { res.json(await this.svc.addSeats(req.params.id, req.body.seats)); } catch (e) { next(e); }
  };
}
