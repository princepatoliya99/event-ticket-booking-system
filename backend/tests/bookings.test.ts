import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import app from "../src/app";
import { User } from "../src/models/User";
import { Event } from "../src/models/Event";
import { Booking } from "../src/models/Booking";
import { userToken, makeEvent } from "./helpers";
let mongo: MongoMemoryServer;
beforeAll(async () => { mongo = await MongoMemoryServer.create(); await mongoose.connect(mongo.getUri()); });
afterAll(async () => { await mongoose.disconnect(); await mongo.stop(); });
beforeEach(async () => { await User.deleteMany({}); await Event.deleteMany({}); await Booking.deleteMany({}); });

async function bookAs(token: string, eventId: string, tickets: unknown) {
  return request(app).post(`/api/events/${eventId}/book`).set("Authorization", `Bearer ${token}`).send({ tickets });
}
describe("Bookings FR-027..FR-048", () => {
  it("FR-027 book succeeds, totalPrice and seats decrement; FR-036 my bookings own only", async () => {
    const token = await userToken(); const other = await userToken("other@test.com");
    const e = await makeEvent({ ticketPrice: 500, seatsAvailable: 10 });
    const res = await bookAs(token, String(e._id), 2);
    expect(res.status).toBe(201); expect(res.body.tickets).toBe(2);
    expect(res.body.totalPrice).toBe(1000); expect(res.body.status).toBe("confirmed");
    const after = await Event.findById(e._id); expect(after!.seatsAvailable).toBe(8);
    const mine = await request(app).get("/api/bookings/me").set("Authorization", `Bearer ${token}`);
    expect(mine.body).toHaveLength(1);
    const theirs = await request(app).get("/api/bookings/me").set("Authorization", `Bearer ${other}`);
    expect(theirs.body).toHaveLength(0);
  });
  it("FR-028 tickets 0/negative/decimal/non-numeric -> 400, seats unchanged", async () => {
    const token = await userToken(); const e = await makeEvent({ seatsAvailable: 10 });
    for (const t of [0, -2, 1.5, "two"]) {
      expect((await bookAs(token, String(e._id), t)).status).toBe(400);
    }
    expect((await Event.findById(e._id))!.seatsAvailable).toBe(10);
  });
  it("FR-029 > seats -> 400; FR-034 sold out -> 400", async () => {
    const token = await userToken();
    const e = await makeEvent({ seatsAvailable: 3 });
    expect((await bookAs(token, String(e._id), 4)).status).toBe(400);
    const sold = await makeEvent({ seatsAvailable: 0 });
    expect((await bookAs(token, String(sold._id), 1)).status).toBe(400);
  });
  it("FR-030 past event -> 400; FR-031 exactly at start -> 400; FR-032 missing event 404; FR-033 unauth 401", async () => {
    const token = await userToken();
    const past = await makeEvent({ dateTime: new Date(Date.now() - 60000) });
    expect((await bookAs(token, String(past._id), 1)).status).toBe(400);
    const atStart = await makeEvent({ dateTime: new Date() });
    expect((await bookAs(token, String(atStart._id), 1)).status).toBe(400);
    const fake = new mongoose.Types.ObjectId();
    expect((await bookAs(token, String(fake), 1)).status).toBe(404);
    const e = await makeEvent();
    expect((await request(app).post(`/api/events/${e._id}/book`).send({ tickets: 1 })).status).toBe(401);
  });
  it("FR-035 two simultaneous bookings for the last seat: only one succeeds", async () => {
    const t1 = await userToken("a@test.com"); const t2 = await userToken("b@test.com");
    const e = await makeEvent({ seatsAvailable: 1 });
    const [r1, r2] = await Promise.all([bookAs(t1, String(e._id), 1), bookAs(t2, String(e._id), 1)]);
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 400]);
    expect((await Event.findById(e._id))!.seatsAvailable).toBe(0);
  });
  it("FR-042..048 cancel: owner ok + seats back, non-owner 403, after start 400, twice 400, missing 404, unauth 401, cancelled still listed", async () => {
    const owner = await userToken("owner@test.com"); const other = await userToken("other2@test.com");
    const e = await makeEvent({ seatsAvailable: 10 });
    const b = await bookAs(owner, String(e._id), 2);
    const id = b.body._id;
    expect((await request(app).post(`/api/bookings/${id}/cancel`).set("Authorization", `Bearer ${other}`)).status).toBe(403);
    const ok = await request(app).post(`/api/bookings/${id}/cancel`).set("Authorization", `Bearer ${owner}`);
    expect(ok.status).toBe(200); expect(ok.body.status).toBe("cancelled");
    expect((await Event.findById(e._id))!.seatsAvailable).toBe(10);
    expect((await request(app).post(`/api/bookings/${id}/cancel`).set("Authorization", `Bearer ${owner}`)).status).toBe(400);
    expect((await Event.findById(e._id))!.seatsAvailable).toBe(10); // returned only once
    const mine = await request(app).get("/api/bookings/me").set("Authorization", `Bearer ${owner}`);
    expect(mine.body.find((x: { _id: string }) => x._id === id).status).toBe("cancelled");
    // after start
    const pastEvent = await makeEvent({ dateTime: new Date(Date.now() + 1000) });
    const b2 = await bookAs(owner, String(pastEvent._id), 1);
    await Event.findByIdAndUpdate(pastEvent._id, { dateTime: new Date(Date.now() - 1000) });
    expect((await request(app).post(`/api/bookings/${b2.body._id}/cancel`).set("Authorization", `Bearer ${owner}`)).status).toBe(400);
    const fake = new mongoose.Types.ObjectId();
    expect((await request(app).post(`/api/bookings/${fake}/cancel`).set("Authorization", `Bearer ${owner}`)).status).toBe(404);
    expect((await request(app).post(`/api/bookings/${id}/cancel`)).status).toBe(401);
  });
});
