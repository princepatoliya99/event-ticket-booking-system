import bcrypt from "bcryptjs";
import { UserRepository } from "../repositories/user.repository";
import { ApiError } from "../utils/errors";
import { signToken, toPublicUser } from "../utils/auth";

export class AuthService {
  constructor(private users: UserRepository = new UserRepository()) {}
  async register(name: string, email: string, password: string) {
    const existing = await this.users.findByEmail(email);
    if (existing) throw new ApiError(409, "EMAIL_EXISTS", "Email already registered.");
    const hash = await bcrypt.hash(password, 10);
    const user = await this.users.create({ name, email, password: hash, role: "user" });
    return { token: signToken(String(user._id), user.role), user: toPublicUser(user) };
  }
  async login(email: string, password: string) {
    const user = await this.users.findByEmail(email);
    if (!user) throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
    return { token: signToken(String(user._id), user.role), user: toPublicUser(user) };
  }
}
