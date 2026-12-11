import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import app from "../src/app";
import { User } from "../src/models/User";
let mongo: MongoMemoryServer;
beforeAll(async () => { mongo = await MongoMemoryServer.create(); await mongoose.connect(mongo.getUri()); });
afterAll(async () => { await mongoose.disconnect(); await mongo.stop(); });
beforeEach(async () => { await User.deleteMany({}); });

describe("Auth FR-001..FR-007", () => {
  it("T-001 FR-001: registers a new user", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "Prince", email: "prince@example.com", password: "secret123" });
    expect(res.status).toBe(201); expect(res.body.token).toBeDefined();
    expect(res.body.user).toMatchObject({ name: "Prince", email: "prince@example.com", role: "user" });
    expect(res.body.user.password).toBeUndefined();
  });
  it("T-002 FR-002: duplicate email -> 409", async () => {
    await request(app).post("/api/auth/register").send({ name: "A", email: "a@x.com", password: "secret123" });
    const res = await request(app).post("/api/auth/register").send({ name: "B", email: "a@x.com", password: "secret123" });
    expect(res.status).toBe(409); expect(res.body.error.message).toBeTruthy();
  });
  it("T-003/004 FR-003: missing field and short password -> 400", async () => {
    expect((await request(app).post("/api/auth/register").send({ email: "a@x.com", password: "secret123" })).status).toBe(400);
    expect((await request(app).post("/api/auth/register").send({ name: "A", email: "bad", password: "secret123" })).status).toBe(400);
    expect((await request(app).post("/api/auth/register").send({ name: "A", email: "a@x.com", password: "123" })).status).toBe(400);
  });
  it("T-005 FR-004: login succeeds", async () => {
    await request(app).post("/api/auth/register").send({ name: "A", email: "a@x.com", password: "secret123" });
    const res = await request(app).post("/api/auth/login").send({ email: "a@x.com", password: "secret123" });
    expect(res.status).toBe(200); expect(res.body.token).toBeDefined();
  });
  it("T-006 FR-005: wrong password -> 401, unknown email -> 401", async () => {
    await request(app).post("/api/auth/register").send({ name: "A", email: "a@x.com", password: "secret123" });
    expect((await request(app).post("/api/auth/login").send({ email: "a@x.com", password: "wrongpass" })).status).toBe(401);
    expect((await request(app).post("/api/auth/login").send({ email: "no@x.com", password: "secret123" })).status).toBe(401);
  });
  it("T-007/008 FR-006/007: no token and invalid token -> 401", async () => {
    expect((await request(app).get("/api/events")).status).toBe(401);
    expect((await request(app).get("/api/events").set("Authorization", "Bearer fake")).status).toBe(401);
  });
});
