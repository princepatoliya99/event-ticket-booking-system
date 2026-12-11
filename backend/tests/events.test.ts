import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import app from "../src/app";
import { User } from "../src/models/User";
import { Event } from "../src/models/Event";
import { adminToken, userToken, makeEvent } from "./helpers";
let mongo: MongoMemoryServer;
beforeAll(async () => { mongo = await MongoMemoryServer.create(); await mongoose.connect(mongo.getUri()); });
afterAll(async () => { await mongoose.disconnect(); await mongo.stop(); });
beforeEach(async () => { await User.deleteMany({}); await Event.deleteMany({}); });
const valid = (code = "EVT-100") => ({ eventCode: code, name: "Rock Night", venue: "City Arena", category: "concert", dateTime: new Date(Date.now() + 86400000).toISOString(), ticketPrice: 500, seatsAvailable: 10 });

describe("Events FR-008..FR-026", () => {
  it("FR-008 admin creates, FR-009 non-admin 403, FR-010 duplicate 409, FR-011 invalid 400", async () => {
    const admin = await adminToken(); const user = await userToken();
    expect((await request(app).post("/api/events").set("Authorization", `Bearer ${admin}`).send(valid())).status).toBe(201);
    expect((await request(app).post("/api/events").set("Authorization", `Bearer ${user}`).send(valid("EVT-101"))).status).toBe(403);
    expect((await request(app).post("/api/events").set("Authorization", `Bearer ${admin}`).send(valid())).status).toBe(409);
    expect((await request(app).post("/api/events").set("Authorization", `Bearer ${admin}`).send({ ...valid("EVT-102"), category: "opera" })).status).toBe(400);
    expect((await request(app).post("/api/events").set("Authorization", `Bearer ${admin}`).send({ ...valid("EVT-103"), ticketPrice: -5 })).status).toBe(400);
  });
  it("FR-012 lists upcoming only sorted, FR-013 unauth 401", async () => {
    const admin = await adminToken();
    await makeEvent({ dateTime: new Date(Date.now() - 86400000), eventCode: "PAST1" });
    await makeEvent({ dateTime: new Date(Date.now() + 2 * 86400000), eventCode: "FUT2", name: "Later" });
    await makeEvent({ dateTime: new Date(Date.now() + 86400000), eventCode: "FUT1", name: "Sooner" });
    const token = await userToken("u2@test.com");
    const res = await request(app).get("/api/events").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200); expect(res.body.events).toHaveLength(2);
    expect(res.body.events[0].name).toBe("Sooner"); expect(res.body.total).toBe(2);
    expect((await request(app).get("/api/events")).status).toBe(401);
    void admin;
  });
  it("FR-014..020 update/delete incl duplicate code, non-admin, not found", async () => {
    const admin = await adminToken(); const user = await userToken();
    const e1 = await makeEvent({ eventCode: "UPD1" }); const e2 = await makeEvent({ eventCode: "UPD2" });
    expect((await request(app).put(`/api/events/${e1._id}`).set("Authorization", `Bearer ${admin}`).send({ name: "New Name" })).status).toBe(200);
    expect((await request(app).put(`/api/events/${e1._id}`).set("Authorization", `Bearer ${user}`).send({ name: "X" })).status).toBe(403);
    expect((await request(app).put(`/api/events/${e1._id}`).set("Authorization", `Bearer ${admin}`).send({ eventCode: "UPD2" })).status).toBe(409);
    const fake = new mongoose.Types.ObjectId();
    expect((await request(app).put(`/api/events/${fake}`).set("Authorization", `Bearer ${admin}`).send({ name: "X" })).status).toBe(404);
    expect((await request(app).delete(`/api/events/${e2._id}`).set("Authorization", `Bearer ${user}`)).status).toBe(403);
    expect((await request(app).delete(`/api/events/${e2._id}`).set("Authorization", `Bearer ${admin}`)).status).toBe(200);
    expect((await request(app).delete(`/api/events/${fake}`).set("Authorization", `Bearer ${admin}`)).status).toBe(404);
  });
  it("FR-021..026 search by name/venue/category/date/price, combined, no matches", async () => {
    const token = await userToken();
    await makeEvent({ eventCode: "S1", name: "Rock Night", venue: "City Arena", category: "concert", ticketPrice: 500, dateTime: new Date(Date.now() + 2 * 86400000) });
    await makeEvent({ eventCode: "S2", name: "Jazz Evening", venue: "Town Hall", category: "concert", ticketPrice: 1500, dateTime: new Date(Date.now() + 20 * 86400000) });
    const byName = await request(app).get("/api/events/search?name=rock").set("Authorization", `Bearer ${token}`);
    expect(byName.body.events).toHaveLength(1);
    const byVenue = await request(app).get("/api/events/search?venue=town").set("Authorization", `Bearer ${token}`);
    expect(byVenue.body.events).toHaveLength(1);
    const byCat = await request(app).get("/api/events/search?category=concert&maxPrice=600").set("Authorization", `Bearer ${token}`);
    expect(byCat.body.events).toHaveLength(1);
    const byDate = await request(app).get(`/api/events/search?from=${new Date(Date.now() + 86400000).toISOString()}&to=${new Date(Date.now() + 3 * 86400000).toISOString()}`).set("Authorization", `Bearer ${token}`);
    expect(byDate.body.events).toHaveLength(1);
    const none = await request(app).get("/api/events/search?name=zzzz-no-such").set("Authorization", `Bearer ${token}`);
    expect(none.status).toBe(200); expect(none.body.events).toEqual([]);
  });
  it("FR-037..041 add-seats: admin ok, non-admin 403, invalid 400, missing 404, unauth 401", async () => {
    const admin = await adminToken(); const user = await userToken();
    const e = await makeEvent({ seatsAvailable: 10 });
    const ok = await request(app).post(`/api/events/${e._id}/add-seats`).set("Authorization", `Bearer ${admin}`).send({ seats: 50 });
    expect(ok.status).toBe(200); expect(ok.body.seatsAvailable).toBe(60);
    expect((await request(app).post(`/api/events/${e._id}/add-seats`).set("Authorization", `Bearer ${user}`).send({ seats: 5 })).status).toBe(403);
    expect((await request(app).post(`/api/events/${e._id}/add-seats`).set("Authorization", `Bearer ${admin}`).send({ seats: 0 })).status).toBe(400);
    expect((await request(app).post(`/api/events/${e._id}/add-seats`).set("Authorization", `Bearer ${admin}`).send({ seats: 2.5 })).status).toBe(400);
    expect((await request(app).post(`/api/events/${e._id}/add-seats`).set("Authorization", `Bearer ${admin}`).send({ seats: "many" })).status).toBe(400);
    const fake = new mongoose.Types.ObjectId();
    expect((await request(app).post(`/api/events/${fake}/add-seats`).set("Authorization", `Bearer ${admin}`).send({ seats: 5 })).status).toBe(404);
    expect((await request(app).post(`/api/events/${e._id}/add-seats`).send({ seats: 5 })).status).toBe(401);
  });
});
