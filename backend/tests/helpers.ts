import request from "supertest";
import app from "../src/app";
import { User } from "../src/models/User";
import { Event } from "../src/models/Event";
import bcrypt from "bcryptjs";

export async function makeUser(email: string, role: "user" | "admin" = "user") {
  const hash = await bcrypt.hash("secret123", 10);
  return User.create({ name: email.split("@")[0], email, password: hash, role });
}
export async function login(email: string) {
  const res = await request(app).post("/api/auth/login").send({ email, password: "secret123" });
  return res.body.token as string;
}
export async function makeEvent(over: Partial<Record<string, unknown>> = {}) {
  const code = `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  return Event.create({
    eventCode: code, name: "Rock Night", venue: "City Arena", category: "concert",
    dateTime: new Date(Date.now() + 5 * 86400000), ticketPrice: 500, seatsAvailable: 10, ...over,
  });
}
export async function adminToken() {
  await makeUser("admin@test.com", "admin");
  return login("admin@test.com");
}
export async function userToken(email = "user@test.com") {
  await makeUser(email, "user");
  return login(email);
}
