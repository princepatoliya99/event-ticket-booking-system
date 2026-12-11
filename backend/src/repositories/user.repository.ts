import { User, IUser } from "../models/User";

export class UserRepository {
  findByEmail(email: string) {
    return User.findOne({ email });
  }
  create(data: Pick<IUser, "name" | "email" | "password" | "role">) {
    return User.create(data);
  }
}
