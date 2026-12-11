import { Request, Response, NextFunction } from "express";
import { AuthService } from "../services/auth.service";
export class AuthController {
  constructor(private auth: AuthService = new AuthService()) {}
  register = async (req: Request, res: Response, next: NextFunction) => {
    try { res.status(201).json(await this.auth.register(req.body.name, req.body.email, req.body.password)); }
    catch (err) { next(err); }
  };
  login = async (req: Request, res: Response, next: NextFunction) => {
    try { res.status(200).json(await this.auth.login(req.body.email, req.body.password)); }
    catch (err) { next(err); }
  };
}
